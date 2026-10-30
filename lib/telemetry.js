const { BASE_URL } = require('./constants');
const log = require('./logger');
const pkg = require('../package.json');

const TOKEN = process.env.BOT_TELEMETRY_TOKEN;
const INTERVAL_MS = 60_000;
const MAX_ERROR_SAMPLES = 20;
const SEND_TIMEOUT_MS = 10_000;

function fresh() {
	return {
		commands: {},
		slash: 0,
		prefix: 0,
		errors: 0,
		errorSamples: [],
		apiCalls: 0,
		apiFailures: 0,
		apiRetries: 0,
		apiLatencyTotal: 0,
		cacheHits: 0,
		cacheMisses: 0,
	};
}

// Counters accumulate until a heartbeat is delivered, so a failed send loses nothing.
let counters = fresh();
let lastSentAt = Date.now();
let timer = null;

function recordCommand(name, kind) {
	counters.commands[name] = (counters.commands[name] || 0) + 1;
	if (kind === 'slash') counters.slash++;
	else counters.prefix++;
}

function recordError(command, err) {
	counters.errors++;
	if (counters.errorSamples.length < MAX_ERROR_SAMPLES) {
		counters.errorSamples.push({
			command: command ? String(command).slice(0, 50) : null,
			message: String(err?.message || err).slice(0, 300),
		});
	}
}

function recordApiCall(ms, ok) {
	counters.apiCalls++;
	counters.apiLatencyTotal += ms;
	if (!ok) counters.apiFailures++;
}

function recordApiRetry() {
	counters.apiRetries++;
}

function recordCache(hit) {
	if (hit) counters.cacheHits++;
	else counters.cacheMisses++;
}

function snapshot(client) {
	const c = counters;
	const ping = client.ws.ping;
	return {
		bot_version: pkg.version,
		interval_seconds: Math.min(3600, Math.max(1, Math.round((Date.now() - lastSentAt) / 1000))),
		uptime_seconds: Math.floor((client.uptime || 0) / 1000),
		ws_ping_ms: Number.isFinite(ping) && ping >= 0 ? Math.round(ping) : null,
		guild_count: client.guilds.cache.size,
		memory_mb: Math.round(process.memoryUsage().rss / 1024 / 1024),
		slash_count: c.slash,
		prefix_count: c.prefix,
		error_count: c.errors,
		api_calls: c.apiCalls,
		api_failures: c.apiFailures,
		api_retries: c.apiRetries,
		api_latency_ms_avg: c.apiCalls > 0 ? Math.round(c.apiLatencyTotal / c.apiCalls) : null,
		cache_hits: c.cacheHits,
		cache_misses: c.cacheMisses,
		commands: c.commands,
		error_samples: c.errorSamples,
	};
}

async function send(client) {
	const sent = counters;
	const body = snapshot(client);
	counters = fresh();
	const sentAt = Date.now();

	try {
		const res = await fetch(`${BASE_URL}/api/bot/heartbeat`, {
			method: 'POST',
			headers: {
				'Authorization': `Bearer ${TOKEN}`,
				'Content-Type': 'application/json',
				'Accept': 'application/json',
			},
			body: JSON.stringify(body),
			signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
		});
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		lastSentAt = sentAt;
	}
	catch (err) {
		log.warn(`Heartbeat failed: ${err.message}`);
		// Fold the undelivered counters back in so the next heartbeat carries them.
		merge(sent);
	}
}

function merge(old) {
	for (const [name, n] of Object.entries(old.commands)) {
		counters.commands[name] = (counters.commands[name] || 0) + n;
	}
	for (const key of ['slash', 'prefix', 'errors', 'apiCalls', 'apiFailures', 'apiRetries', 'apiLatencyTotal', 'cacheHits', 'cacheMisses']) {
		counters[key] += old[key];
	}
	counters.errorSamples = [...old.errorSamples, ...counters.errorSamples].slice(0, MAX_ERROR_SAMPLES);
}

function start(client) {
	if (!TOKEN) {
		log.warn('BOT_TELEMETRY_TOKEN is not set; heartbeat reporting is disabled');
		return;
	}
	if (timer) return;
	lastSentAt = Date.now();
	send(client);
	timer = setInterval(() => send(client), INTERVAL_MS);
	timer.unref();
	log.info('Heartbeat reporting enabled');
}

module.exports = { start, recordCommand, recordError, recordApiCall, recordApiRetry, recordCache };
