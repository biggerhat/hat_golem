const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const {
	apiSearch, apiDetail, pageUrl, multiResultEmbed,
} = require('../lib/api');
const { EMBED_COLOR } = require('../lib/constants');

module.exports = {
	name: 'keyword',
	aliases: ['bkeyword'],
	description: 'Look up a keyword and its characters',
	autocompleteEndpoint: 'keywords',
	slash: new SlashCommandBuilder()
		.setName('keyword')
		.setDescription('Look up a keyword and its characters')
		.addStringOption((opt) => opt.setName('query').setDescription('Keyword name to search for').setRequired(true).setAutocomplete(true)),
	async execute(search) {
		const results = await apiSearch('keywords', search);
		if (!results.length) return null;

		if (results.length > 1) {
			return multiResultEmbed(search, results,
				(k) => `[${k.name}](${pageUrl(`/keywords/${k.slug}`)})`);
		}

		const keyword = await apiDetail('keywords', results[0]);
		const chars = keyword.characters || [];
		const url = pageUrl(`/keywords/${keyword.slug}`);

		let description = `[${keyword.name} Page](${url})`;
		if (chars.length) {
			description += `\n\n${chars
				.map((c) => `[${c.display_name}](${pageUrl(`/characters/${c.slug}`)})`)
				.join('\n')}`;
		}

		const embed = new EmbedBuilder()
			.setColor(EMBED_COLOR)
			.setTitle(keyword.name)
			.setURL(url)
			.setDescription(description.slice(0, 4096));

		if (chars.length) {
			const stations = {};
			for (const c of chars) {
				const s = c.station_label || c.station || 'Other';
				stations[s] = (stations[s] || 0) + 1;
			}
			const breakdown = Object.entries(stations)
				.map(([s, n]) => `${s}: ${n}`)
				.join(' | ');

			embed.addFields(
				{ name: 'Characters', value: `${chars.length}`, inline: true },
				{ name: 'Breakdown', value: breakdown, inline: true },
			);
		}

		return embed;
	},
};
