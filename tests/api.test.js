const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { mockFetch } = require('./helpers');
const api = require('../lib/api');

beforeEach(() => api.resetForTests());

test('apiSearch returns data and sends a User-Agent', async () => {
	const calls = mockFetch([{ body: { data: [{ name: 'Coryphee' }] } }]);
	const data = await api.apiSearch('characters', 'cory');
	assert.deepEqual(data, [{ name: 'Coryphee' }]);
	assert.match(calls[0].options.headers['User-Agent'], /^hat-golem\//);
	assert.match(calls[0].url, /\/characters\?search=cory&per_page=25$/);
});

test('identical requests are cached', async () => {
	const calls = mockFetch([{ body: { data: [1] } }]);
	await api.apiSearch('actions', 'x');
	await api.apiSearch('actions', 'x');
	assert.equal(calls.length, 1);
});

test('concurrent identical requests share one call', async () => {
	const calls = mockFetch([{ body: { data: [1] } }]);
	await Promise.all([api.apiSearch('actions', 'y'), api.apiSearch('actions', 'y'), api.apiSearch('actions', 'y')]);
	assert.equal(calls.length, 1);
});

test('5xx is retried once, then succeeds', async () => {
	const calls = mockFetch([{ status: 503 }, { body: { data: ['ok'] } }]);
	assert.deepEqual(await api.apiSearch('tokens', 'a'), ['ok']);
	assert.equal(calls.length, 2);
});

test('404 is not retried and exposes the status', async () => {
	const calls = mockFetch([{ status: 404 }]);
	await assert.rejects(api.apiFetch('/crews/nope'), (err) => err instanceof api.ApiError && err.status === 404);
	assert.equal(calls.length, 1);
});

test('network errors are retried, then reported as status 0', async () => {
	const calls = mockFetch([new Error('boom')]);
	await assert.rejects(api.apiSearch('tokens', 'b'), (err) => err instanceof api.ApiError && err.status === 0);
	assert.equal(calls.length, 2);
});

test('429 is not retried and blocks further calls until Retry-After passes', async () => {
	const calls = mockFetch([{ status: 429, headers: { 'retry-after': '30' } }]);
	await assert.rejects(api.apiSearch('keywords', 'a'), (err) => err.rateLimited && err.retryAfter === 30);
	assert.equal(calls.length, 1);
	assert.ok(api.rateLimitedFor() > 0 && api.rateLimitedFor() <= 30);

	await assert.rejects(api.apiSearch('keywords', 'other'), (err) => err.rateLimited);
	assert.equal(calls.length, 1, 'no request is made while blocked');
});

test('findExactMatch is case-insensitive across fields and returns null for no match', () => {
	const items = [{ name: 'Coryphee Duet', display_name: 'Coryphee Duet' }, { name: 'Coryphee', display_name: 'Coryphee' }];
	assert.equal(api.findExactMatch(items, ' coryphee ', ['display_name']).name, 'Coryphee');
	assert.equal(api.findExactMatch(items, 'cory', ['display_name']), null);
	assert.equal(api.findExactMatch([], 'x', ['name']), null);
});
