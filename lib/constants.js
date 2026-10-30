const BASE_URL = process.env.API_BASE_URL || 'https://biggerhat.net';

module.exports = {
	BASE_URL,
	API_BASE: `${BASE_URL}/api/v1`,
	EMBED_COLOR: 0x000000,
	ACCENT_COLOR: 0x685A2D,
	CACHE_TTL: 5 * 60 * 1000,
	CACHE_MAX_SIZE: 500,
	COOLDOWN_MS: 3000,
};
