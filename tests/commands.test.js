const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { mockFetch } = require('./helpers');
const api = require('../lib/api');
const crewbuild = require('../commands/crewbuild');
const lore = require('../commands/lore');
const pkgCmd = require('../commands/package');

beforeEach(() => api.resetForTests());

const build = {
	name: 'Hamasaki Crew', share_code: 'WzTMzX9QDno5', faction: 'ten_thunders', master: 'Youko Hamasaki, Unseen',
	encounter_size: 50, user: 'Tester', url: 'https://biggerhat.net/tools/crew-builder/share/WzTMzX9QDno5',
	members: [{ display_name: 'Hinamatsu', cost: 9 }, { display_name: 'Bunraku', cost: 5 }],
	crew_upgrades: [{ name: 'Cunning Patience', is_active: true }, { name: 'Unused', is_active: false }],
};

test('crewbuild: a 12-character share code fetches the build directly', async () => {
	const calls = mockFetch([{ body: build }]);
	const embed = await crewbuild.execute('WzTMzX9QDno5');
	assert.equal(calls.length, 1);
	assert.match(calls[0].url, /\/crews\/WzTMzX9QDno5$/);
	assert.equal(embed.data.title, 'Hamasaki Crew');
	assert.match(embed.data.description, /Hinamatsu \(9\)/);
	assert.match(embed.data.description, /Ten Thunders · 50ss/);
	assert.match(embed.data.description, /Cunning Patience/);
	assert.doesNotMatch(embed.data.description, /Unused/);
});

test('crewbuild: an unknown share code falls back to a name search, then returns null', async () => {
	mockFetch([{ status: 404 }, { body: { data: [] } }]);
	assert.equal(await crewbuild.execute('doesnotexist'), null);
});

test('crewbuild: several name matches give a paginated picker with share codes', async () => {
	mockFetch([{ body: { data: [
		{ name: 'A', url: 'https://x/a', master: 'M1', share_code: 'AAAAAAAAAAAA' },
		{ name: 'B', url: 'https://x/b', master: 'M2', share_code: 'BBBBBBBBBBBB' },
	] } }]);
	const result = await crewbuild.execute('crew');
	assert.equal(result.paginated, true);
	assert.match(result.formatLine(result.items[0]), /\[A\]\(https:\/\/x\/a\) · M1 · `AAAAAAAAAAAA`/);
});

test('lore: a single entry lists its sources and characters', async () => {
	mockFetch([{ body: { data: [{
		name: 'A Great Adventure', slug: 'a-great-adventure',
		media: [{ name: 'Twisting Fates', type_label: 'Rulebook', link: 'https://example.com/tf' }],
		characters: [{ display_name: 'Hanged', slug: 'hanged' }],
	}] } }]);
	const embed = await lore.execute('great adventure');
	assert.equal(embed.data.title, 'A Great Adventure');
	const fields = Object.fromEntries(embed.data.fields.map((f) => [f.name, f.value]));
	assert.match(fields['Appears in'], /\[Twisting Fates\]\(https:\/\/example.com\/tf\) \(Rulebook\)/);
	assert.match(fields.Characters, /\[Hanged\]\(https:\/\/biggerhat.net\/characters\/hanged\)/);
});

test('lore: no results returns null', async () => {
	mockFetch([{ body: { data: [] } }]);
	assert.equal(await lore.execute('zzz'), null);
});

test('package: a package without a category still builds an embed', async () => {
	mockFetch([{ body: { data: [{ name: 'Mystery Box', slug: 'mystery-box', category: null, category_label: null, factions: ['arcanists'] }] } }]);
	const embed = await pkgCmd.execute('mystery');
	assert.equal(embed.data.title, 'Mystery Box');
	assert.ok(!embed.data.fields.some((f) => f.name === 'Category'));
});

test('package: a single package shows its category when it has one', async () => {
	mockFetch([{ body: { data: [{ name: 'Core Box', slug: 'core-box', category: 'core_box', category_label: 'Core Box' }] } }]);
	const embed = await pkgCmd.execute('core');
	assert.deepEqual(embed.data.fields.find((f) => f.name === 'Category')?.value, 'Core Box');
});
