const { API_BASE, BASE_URL, CACHE_TTL, CACHE_MAX_SIZE } = require('./constants');
const log = require('./logger');
const telemetry = require('./telemetry');

const cache = new Map();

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

setInterval(pruneCache, 60_000);

async function apiSearch(endpoint, search, extraParams = {}) {
	const params = new URLSearchParams({ search, per_page: '25', ...extraParams });
	const cacheKey = `${endpoint}?${params}`;

	const cached = cache.get(cacheKey);
	if (cached && Date.now() - cached.time < CACHE_TTL) {
		telemetry.recordCache(true);
		return cached.data;
	}
	telemetry.recordCache(false);

	let lastError;
	for (let attempt = 0; attempt < 2; attempt++) {
		const started = Date.now();
		try {
			const res = await fetch(`${API_BASE}/${endpoint}?${params}`);
			if (!res.ok) throw new Error(`API error: ${res.status}`);
			const json = await res.json();
			const data = json.data || [];
			cache.set(cacheKey, { data, time: Date.now() });
			telemetry.recordApiCall(Date.now() - started, true);
			return data;
		}
		catch (err) {
			lastError = err;
			telemetry.recordApiCall(Date.now() - started, false);
			if (attempt === 0) {
				telemetry.recordApiRetry();
				log.warn(`API retry for ${endpoint}: ${err.message}`);
			}
		}
	}
	throw lastError;
}

async function apiFetch(path) {
	const cacheKey = path;
	const cached = cache.get(cacheKey);
	if (cached && Date.now() - cached.time < CACHE_TTL) {
		telemetry.recordCache(true);
		return cached.data;
	}
	telemetry.recordCache(false);

	const started = Date.now();
	try {
		const res = await fetch(`${API_BASE}${path}`);
		if (!res.ok) throw new Error(`API error: ${res.status}`);
		const data = await res.json();
		cache.set(cacheKey, { data, time: Date.now() });
		telemetry.recordApiCall(Date.now() - started, true);
		return data;
	}
	catch (err) {
		telemetry.recordApiCall(Date.now() - started, false);
		throw err;
	}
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

module.exports = { apiSearch, apiFetch, pageUrl, resolveImageUrl, multiResultEmbed, findExactMatch };
