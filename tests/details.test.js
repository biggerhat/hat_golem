const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { mockFetch } = require('./helpers');
const api = require('../lib/api');
const autocomplete = require('../lib/autocomplete');
const { escapeText, label } = require('../lib/text');
const keyword = require('../commands/keyword');
const action = require('../commands/action');
const trigger = require('../commands/trigger');
const pkg = require('../commands/package');
const blueprint = require('../commands/blueprint');
const marker = require('../commands/marker');
const crewbuild = require('../commands/crewbuild');

beforeEach(() => {
	api.resetForTests();
	autocomplete.resetForTests();
});

const fieldsOf = (embed) => Object.fromEntries((embed.data.fields || []).map((f) => [f.name, f.value]));

test('keyword: the list result is topped up from the detail endpoint, which is where the characters are', async () => {
	const calls = mockFetch([
		{ body: { data: [{ name: 'Academic', slug: 'academic' }] } },
		{ body: { data: { name: 'Academic', slug: 'academic', characters: [
			{ display_name: 'Alpha', slug: 'alpha', station_label: 'Master' },
			{ display_name: 'Beta', slug: 'beta', station_label: 'Henchman' },
		] } } },
	]);
	const embed = await keyword.execute('academic');
	assert.equal(calls.length, 2);
	assert.match(calls[0].url, /\/keywords\?/);
	assert.match(calls[1].url, /\/keywords\/academic$/);
	assert.match(embed.data.description, /^\[Academic Page\]/, 'the page link comes first so truncation cannot cut it');
	assert.match(embed.data.description, /\[Alpha\]\(https:\/\/biggerhat.net\/characters\/alpha\)/);
	assert.equal(fieldsOf(embed).Characters, '2');
	assert.match(fieldsOf(embed).Breakdown, /Master: 1 \| Henchman: 1/);
});

test('a detail lookup that fails falls back to the list result instead of failing the command', async () => {
	const calls = mockFetch([
		{ body: { data: [{ name: 'Academic', slug: 'academic' }] } },
		{ status: 404 },
	]);
	const embed = await keyword.execute('academic');
	assert.equal(calls.length, 2);
	assert.equal(embed.data.title, 'Academic');
	assert.equal(fieldsOf(embed).Characters, undefined);

	api.resetForTests();
	mockFetch([
		{ body: { data: [{ name: 'Academic', slug: 'academic' }] } },
		{ status: 429, headers: { 'retry-after': '30' } },
	]);
	assert.equal((await keyword.execute('academic')).data.title, 'Academic');
});

test('several matches show the picker without spending a detail request', async () => {
	const calls = mockFetch([{ body: { data: [{ name: 'Academic', slug: 'academic' }, { name: 'Academy', slug: 'academy' }] } }]);
	const result = await keyword.execute('acad');
	assert.equal(result.paginated, true);
	assert.equal(calls.length, 1);
});

test('action: triggers come from the detail record, and missing labels never print "undefined"', async () => {
	mockFetch([
		{ body: { data: [{ name: 'Arctic Pull', slug: 'arctic-pull', range: '8' }] } },
		{ body: { data: { name: 'Arctic Pull', slug: 'arctic-pull', range: '8', triggers: [{ name: 'Frozen Heart', description: 'Gain a token.' }] } } },
	]);
	const embed = await action.execute('arctic pull');
	assert.match(fieldsOf(embed).Triggers, /\*\*Frozen Heart\*\* — Gain a token\./);
	assert.equal(fieldsOf(embed).Type, undefined);
	assert.equal(fieldsOf(embed).Range, '8"');
	assert.ok(!JSON.stringify(embed.data).includes('undefined'));
});

test('trigger: "Used By" comes from the detail record', async () => {
	mockFetch([
		{ body: { data: [{ name: 'And Roses', slug: 'and-roses' }] } },
		{ body: { data: { name: 'And Roses', slug: 'and-roses', actions: [{ name: 'Thorns' }] } } },
	]);
	assert.match(fieldsOf(await trigger.execute('roses'))['Used By'], /\[Thorns\]/);
});

test('package: characters and store links come from the detail record, factions are readable', async () => {
	mockFetch([
		{ body: { data: [{ name: 'Starter', slug: 'starter', category_label: 'Box', factions: ['ten_thunders'] }] } },
		{ body: { data: { name: 'Starter', slug: 'starter', category_label: 'Box', factions: ['ten_thunders'], characters: [{ display_name: 'Yasunori', slug: 'yasunori' }], store_links: [{ store_name: 'Wyrd', url: 'https://wyrd.example/x' }] } } },
	]);
	const fields = fieldsOf(await pkg.execute('starter'));
	assert.equal(fields.Factions, 'Ten Thunders');
	assert.match(fields.Characters, /\[Yasunori\]/);
	assert.match(fields.Buy, /\[Wyrd\]\(https:\/\/wyrd.example\/x\)/);
});

test('blueprint: the detail route uses the id, and the version is readable', async () => {
	const calls = mockFetch([
		{ body: { data: [{ id: 42, name: 'Jack Daw', slug: 'jack-daw', sculpt_version: 'third_edition' }] } },
		{ body: { data: { id: 42, name: 'Jack Daw', slug: 'jack-daw', sculpt_version: 'third_edition', characters: [{ display_name: 'Jack Daw', slug: 'jack-daw' }] } } },
	]);
	const fields = fieldsOf(await blueprint.execute('jack'));
	assert.match(calls[1].url, /\/blueprints\/42$/);
	assert.equal(fields.Version, 'Third Edition');
	assert.match(fields.Characters, /\[Jack Daw\]/);
});

test('marker: terrain traits come from the detail record', async () => {
	mockFetch([
		{ body: { data: [{ name: 'Scrap', slug: 'scrap', base: '30', base_label: '30mm' }] } },
		{ body: { data: { name: 'Scrap', slug: 'scrap', base: '30', base_label: '30mm', terrains: [{ name: 'Hazardous' }] } } },
	]);
	assert.equal(fieldsOf(await marker.execute('scrap'))['Terrain Traits'], 'Hazardous');
});

test('crewbuild: text written by other players cannot turn into links or formatting', async () => {
	const evil = 'x](https://evil.example) y [';
	mockFetch([{ body: { data: [
		{ name: evil, url: 'https://x/a', master: '**Boss**', share_code: 'AAAAAAAAAAAA' },
		{ name: 'B', url: 'https://x/b', master: 'M2', share_code: 'BBBBBBBBBBBB' },
	] } }]);
	const picker = await crewbuild.execute('crew');
	const line = picker.formatLine(picker.items[0]);
	assert.doesNotMatch(line, /(^|[^\\])\]\(https:\/\/evil/);
	assert.match(line, /\\\*\\\*Boss\\\*\\\*/);

	api.resetForTests();
	mockFetch([{ body: {
		name: 'n', url: 'https://x/a', faction: 'ten_thunders', master: 'M', user: evil, members: [{ display_name: evil, cost: 1 }], crew_upgrades: [{ name: evil }],
	} }]);
	const embed = await crewbuild.execute('WzTMzX9QDno5');
	assert.doesNotMatch(embed.data.description, /(^|[^\\])\]\(https:\/\/evil/);
});

test('escapeText and label', () => {
	assert.equal(escapeText('a [b](c) *d* <@1>'), 'a \\[b\\](c) \\*d\\* \\<@1\\>');
	assert.equal(escapeText(null), '');
	assert.equal(label('ten_thunders'), 'Ten Thunders');
	assert.equal(label(null), '');
});

test('suggest backs off after a failed download instead of retrying on every keystroke', async (t) => {
	const calls = mockFetch([{ status: 500 }]);
	let fallbacks = 0;
	const fallback = async () => {
		fallbacks++;
		return [];
	};
	const opts = { endpoint: 'actions', fallback };
	const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

	await autocomplete.suggest('al', opts);
	await settle();
	const downloads = calls.length;
	assert.equal(fallbacks, 1);

	await autocomplete.suggest('ali', opts);
	await autocomplete.suggest('alic', opts);
	await settle();
	assert.equal(calls.length, downloads, 'no new download while backing off');
	assert.equal(fallbacks, 1, 'no fallback searches either');

	const now = Date.now();
	t.mock.method(Date, 'now', () => now + 61_000);
	await autocomplete.suggest('alice', opts);
	await settle();
	assert.ok(calls.length > downloads, 'tries again once the pause is over');
});
