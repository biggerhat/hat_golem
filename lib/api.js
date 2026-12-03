const pkg = require('../package.json');
const {
	API_BASE, BASE_URL, CACHE_TTL, CACHE_MAX_SIZE, REQUEST_TIMEOUT_MS, DEFAULT_RETRY_AFTER_S,
} = require('./constants');
const log = require('./logger');
const telemetry = require('./telemetry');

const cache = new Map();
const inflight = new Map();
let blockedUntil = 0;

/** An API failure. `status` is the HTTP status (0 for network errors/timeouts); `retryAfter` is in seconds. */
class ApiError extends Error {
	constructor(message, { status = 0, retryAfter = 0 } = {}) {
		super(message);
		this.name = 'ApiError';
		this.status = status;
		this.retryAfter = retryAfter;
	}

	get rateLimited() {
		return this.status === 429;
	}
}

function pruneCache() {
	const now = Date.now();
	for (const [key, entry] of cache) {
		if (now - entry.time > CACHE_TTL) cache.delete(key);
	}
	if (cache.size > CACHE_MAX_SIZE) {
		const excess = cache.size - CACHE_MAX_SIZE;
		const keys = [...cache.keys()].slice(0, excess);
		for (const key of keys) cache.delete(key);
	}
}

setInterval(pruneCache, 60_000).unref();

/** Seconds left of an active rate-limit block, or 0. */
function rateLimitedFor() {
	return Math.max(0, Math.ceil((blockedUntil - Date.now()) / 1000));
}

function parseRetryAfter(res) {
	const seconds = Number.parseInt(res.headers.get('retry-after'), 10);
	return Number.isFinite(seconds) && seconds > 0 ? seconds : DEFAULT_RETRY_AFTER_S;
}

/**
 * GET one URL as JSON. Network errors, timeouts and 5xx are retried `retries` times; 4xx are not.
 * A 429 is never retried: it opens a block so no further calls are made until Retry-After passes,
 * because retrying a rate-limited API only makes it worse.
 */
async function request(url, { retries = 1, timeout = REQUEST_TIMEOUT_MS } = {}) {
	const wait = rateLimitedFor();
	if (wait > 0) throw new ApiError('API rate limit active', { status: 429, retryAfter: wait });

	let lastError;
	for (let attempt = 0; attempt <= retries; attempt++) {
		const started = Date.now();
		try {
			const res = await fetch(url, {
				headers: { 'Accept': 'application/json', 'User-Agent': `hat-golem/${pkg.version}` },
				signal: AbortSignal.timeout(timeout),
			});
			if (res.status === 429) {
				const retryAfter = parseRetryAfter(res);
				blockedUntil = Date.now() + retryAfter * 1000;
				telemetry.recordApiCall(Date.now() - started, false);
				log.warn(`API rate limited; pausing requests for ${retryAfter}s`);
				throw new ApiError('API rate limited', { status: 429, retryAfter });
			}
			if (!res.ok) throw new ApiError(`API error: ${res.status}`, { status: res.status });
			const json = await res.json();
			telemetry.recordApiCall(Date.now() - started, true);
			return json;
		}
		catch (err) {
			lastError = err instanceof ApiError ? err : new ApiError(err.name === 'TimeoutError' ? 'API request timed out' : `API request failed: ${err.message}`);
			if (lastError.status !== 429) telemetry.recordApiCall(Date.now() - started, false);
			const retryable = lastError.status === 0 || lastError.status >= 500;
			if (!retryable || attempt === retries) break;
			telemetry.recordApiRetry();
			log.warn(`API retry for ${url.replace(API_BASE, '')}: ${lastError.message}`);
		}
	}
	throw lastError;
}

/** Cache + de-duplicate concurrent identical requests (several users asking for the same thing). */
async function cached(key, load) {
	const hit = cache.get(key);
	if (hit && Date.now() - hit.time < CACHE_TTL) {
		telemetry.recordCache(true);
		return hit.data;
	}
	telemetry.recordCache(false);

	if (inflight.has(key)) return inflight.get(key);
	const pending = load()
		.then((data) => {
			cache.set(key, { data, time: Date.now() });
			return data;
		})
		.finally(() => inflight.delete(key));
	inflight.set(key, pending);
	return pending;
}

async function apiSearch(endpoint, search, extraParams = {}, options = {}) {
	const params = new URLSearchParams({ search, per_page: '25', ...extraParams });
	return cached(`${endpoint}?${params}`, async () => {
		const json = await request(`${API_BASE}/${endpoint}?${params}`, options);
		return json.data || [];
	});
}

async function apiFetch(path, options = {}) {
	return cached(path, () => request(`${API_BASE}${path}`, options));
}

/**
 * List endpoints leave out nested data (a keyword's characters, an action's triggers, a package's store links),
 * so commands that show it fetch the full record once they have a single result. That is one extra, cached
 * request. If it fails the list item is used as it is, so the command still answers with what it has.
 */
async function apiDetail(endpoint, item, key = 'slug') {
	if (item?.[key] === undefined || item?.[key] === null) return item;
	try {
		const data = await apiFetch(`/${endpoint}/${encodeURIComponent(item[key])}`);
		return { ...item, ...(data.data || data) };
	}
	catch (err) {
		if (!(err instanceof ApiError)) throw err;
		log.warn(`No detail for ${endpoint}/${item[key]}: ${err.message}`);
		return item;
	}
}

/** One page of a list endpoint, with the paging info. Used to build the autocomplete indexes. */
async function apiPage(endpoint, page, extraParams = {}, options = {}) {
	const params = new URLSearchParams({ per_page: '100', page: String(page), ...extraParams });
	const json = await request(`${API_BASE}/${endpoint}?${params}`, options);
	return { items: json.data || [], lastPage: json.meta?.last_page ?? json.last_page ?? 1 };
}

function pageUrl(path) {
	return `${BASE_URL}${path}`;
}

function resolveImageUrl(url) {
	if (!url) return null;
	if (url.startsWith('http')) return url;
	return `${BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

function multiResultEmbed(search, items, formatLine) {
	return { paginated: true, title: `Multiple Results for "${search}"`, items, formatLine };
}

/**
 * Find a result whose value in any of the given fields is a case-insensitive
 * exact match for `search`. Lets commands short-circuit the multi-result list
 * when the user typed the full name — e.g. `!mini Coryphee` should return the
 * Coryphee record directly rather than a picker that includes Coryphee Duet.
 *
 * The V1 API already orders exact matches first, but the bot was treating any
 * `results.length > 1` as a multi-result picker; this helper closes that gap
 * without changing API behavior for other consumers.
 */
function findExactMatch(items, search, fields) {
	if (!items?.length || !search) return null;
	const needle = String(search).trim().toLowerCase();
	if (!needle) return null;
	return items.find((item) => fields.some((f) => String(item?.[f] ?? '').toLowerCase() === needle)) ?? null;
}

/** Test helper: forget cached responses and any rate-limit block. */
function resetForTests() {
	cache.clear();
	inflight.clear();
	blockedUntil = 0;
}

module.exports = {
	ApiError, apiSearch, apiFetch, apiDetail, apiPage, pageUrl, resolveImageUrl, multiResultEmbed, findExactMatch, rateLimitedFor, resetForTests,
};
