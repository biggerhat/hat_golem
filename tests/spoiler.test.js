const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { mockFetch } = require('./helpers');
const api = require('../lib/api');
const spoiler = require('../commands/spoiler');

beforeEach(() => api.resetForTests());

const spoilerChar = { display_name: 'Newcomer, Fresh Face', slug: 'newcomer', faction: 'guild', station: 'master', release_status: 'spoiler' };
const releasedChar = { display_name: 'Newcomer Duet', slug: 'newcomer-duet', release_status: 'released' };

test('spoiler: asks the API for spoilers and looks in characters, upgrades and keywords by default', async () => {
	const calls = mockFetch([{ body: { data: [spoilerChar] } }, { body: { data: [] } }, { body: { data: [] } }]);
	await spoiler.execute('newcomer');

	const urls = calls.map((c) => c.url);
	assert.equal(calls.length, 3);
	assert.ok(urls.every((u) => /include=spoiler/.test(u)));
	assert.ok(urls.some((u) => /\/characters\?/.test(u)) && urls.some((u) => /\/upgrades\?/.test(u)) && urls.some((u) => /\/keywords\?/.test(u)));
});

test('spoiler: a type goes to one endpoint only', async () => {
	const calls = mockFetch([{ body: { data: [] } }]);
	await spoiler.execute('newcomer', { type: 'action' });

	assert.equal(calls.length, 1);
	assert.match(calls[0].url, /\/actions\?/);
});

test('spoiler: hides the answer behind spoiler tags and links to the page', async () => {
	mockFetch([{ body: { data: [spoilerChar] } }, { body: { data: [] } }, { body: { data: [] } }]);
	const embed = await spoiler.execute('newcomer');

	assert.equal(embed.data.title, 'Spoiler');
	assert.doesNotMatch(embed.data.title + embed.data.footer.text, /Newcomer/);
	assert.match(embed.data.description, /\|\|Character: Newcomer, Fresh Face\|\|/);
	assert.match(embed.data.description, /\|\|\[View on BiggerHat\]\(https:\/\/biggerhat.net\/characters\/newcomer\)\|\|/);
});

test('spoiler: released cards are never shown, even if the API returns them', async () => {
	mockFetch([{ body: { data: [releasedChar] } }, { body: { data: [] } }, { body: { data: [] } }]);

	assert.equal(await spoiler.execute('newcomer'), null);
});

test('spoiler: an older API that ignores include (no release_status) finds nothing rather than leaking', async () => {
	mockFetch([{ body: { data: [{ display_name: 'Someone', slug: 'someone' }] } }, { body: { data: [] } }, { body: { data: [] } }]);

	assert.equal(await spoiler.execute('someone'), null);
});

test('spoiler: several matches give a picker with every line hidden', async () => {
	mockFetch([
		{ body: { data: [spoilerChar] } },
		{ body: { data: [{ name: 'Newcomer Badge', slug: 'newcomer-badge', release_status: 'spoiler' }] } },
		{ body: { data: [] } },
	]);
	const result = await spoiler.execute('newcomer');

	assert.equal(result.paginated, true);
	assert.equal(result.items.length, 2);
	for (const item of result.items) assert.match(result.formatLine(item), /^\|\|.*\|\|$/);
});

test('spoiler: text from the API cannot end the spoiler early', async () => {
	mockFetch([{ body: { data: [{ name: 'Sneaky', slug: 'sneaky', description: 'a || b [x](https://evil.example)', release_status: 'spoiler' }] } }]);
	const embed = await spoiler.execute('sneaky', { type: 'keyword' });

	assert.match(embed.data.description, /\|\|a \\\|\\\| b \\\[x\\\]\(https:\/\/evil.example\)\|\|/);
});

test('spoiler: a type that is not a kind falls back to the default places', async () => {
	const calls = mockFetch([{ body: { data: [] } }]);
	await spoiler.execute('x', { type: 'nonsense' });

	assert.equal(calls.length, 3);
});
