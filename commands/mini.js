const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { apiSearch, pageUrl, resolveImageUrl, multiResultEmbed, findExactMatch } = require('../lib/api');
const { EMBED_COLOR } = require('../lib/constants');

const STANDARD_VERSIONS = ['first_edition', 'second_edition', 'third_edition', 'fourth_edition'];
const PROMO_VERSIONS = ['alternate_model', 'special_edition', 'nightmare', 'rotten_harvest'];

const VERSION_CHOICES = [
	{ name: 'Standard (default)', value: 'standard' },
	{ name: 'Alternate', value: 'alternate_model' },
	{ name: 'Special Edition', value: 'special_edition' },
	{ name: 'Nightmare', value: 'nightmare' },
	{ name: 'Rotten Harvest', value: 'rotten_harvest' },
	{ name: 'Any Promo', value: 'promo' },
];

const PREFIX_FLAGS = {
	'--alt': 'alternate_model',
	'--special': 'special_edition',
	'--nightmare': 'nightmare',
	'--rotten': 'rotten_harvest',
	'--promo': 'promo',
};

function pickMiniature(miniatures, version) {
	if (!miniatures?.length) return null;

	let pool;
	if (version === 'promo') {
		pool = miniatures.filter((m) => PROMO_VERSIONS.includes(m.version));
	}
	else if (version && version !== 'standard') {
		pool = miniatures.filter((m) => m.version === version);
	}
	else {
		pool = miniatures.filter((m) => STANDARD_VERSIONS.includes(m.version));
	}

	if (!pool.length) pool = miniatures;
	return pool[Math.floor(Math.random() * pool.length)];
}

module.exports = {
	name: 'mini',
	aliases: ['bmini'],
	description: 'Search for a character/mini',
	autocompleteEndpoint: 'characters',
	autocompleteNameField: 'display_name',
	slash: new SlashCommandBuilder()
		.setName('mini')
		.setDescription('Search for a character/mini')
		.addStringOption((opt) => opt.setName('query').setDescription('Character name to search for').setRequired(true).setAutocomplete(true))
		.addStringOption((opt) => opt.setName('version').setDescription('Miniature version to show')
			.addChoices(...VERSION_CHOICES)),
	async execute(search, options = {}) {
		let version = options.version || 'standard';
		let cleanSearch = search;

		for (const [flag, val] of Object.entries(PREFIX_FLAGS)) {
			if (search.toLowerCase().includes(flag)) {
				version = val;
				cleanSearch = search.replace(new RegExp(flag, 'gi'), '').trim();
				break;
			}
		}

		const results = await apiSearch('characters', cleanSearch);
		if (!results.length) return null;

		// Exact-name match wins even when multiple substring matches exist —
		// `!mini Coryphee` should resolve directly to Coryphee, not show a
		// picker that includes Coryphee Duet. The API surfaces `name`,
		// `display_name`, and `nicknames`; check all three so users typing any
		// of them get the same direct hit.
		const exact = findExactMatch(results, cleanSearch, ['display_name', 'name', 'nicknames']);
		if (!exact && results.length > 1) {
			return multiResultEmbed(cleanSearch, results,
				(c) => `[${c.display_name}](${pageUrl(`/characters/${c.slug}`)})`);
		}

		const char = exact ?? results[0];
		const mini = pickMiniature(char.miniatures, version);
		const url = pageUrl(`/characters/${char.slug}`);

		const embed = new EmbedBuilder()
			.setColor(EMBED_COLOR)
			.setTitle(char.display_name)
			.setURL(url);

		const parts = [`[View on BiggerHat](${url})`];
		if (mini?.version_label) parts.push(`**Version:** ${mini.version_label}`);
		embed.setDescription(parts.join('\n'));

		const img = resolveImageUrl(mini?.combination_image) || resolveImageUrl(mini?.front_image);
		if (img) embed.setImage(img);

		return embed;
	},
};
