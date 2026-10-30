const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { apiSearch, pageUrl, resolveImageUrl, multiResultEmbed } = require('../lib/api');
const { EMBED_COLOR } = require('../lib/constants');

module.exports = {
	name: 'strategy',
	aliases: ['bstrategy'],
	description: 'Look up a strategy',
	autocompleteEndpoint: 'strategies',
	slash: new SlashCommandBuilder()
		.setName('strategy')
		.setDescription('Look up a strategy')
		.addStringOption((opt) => opt.setName('query').setDescription('Strategy name to search for').setRequired(true).setAutocomplete(true)),
	async execute(search) {
		const results = await apiSearch('strategies', search);
		if (!results.length) return null;

		if (results.length > 1) {
			return multiResultEmbed(search, results,
				(s) => `[${s.name}](${pageUrl(`/strategies/${s.slug}`)})`);
		}

		const strategy = results[0];
		const url = pageUrl(`/strategies/${strategy.slug}`);
		const embed = new EmbedBuilder()
			.setColor(EMBED_COLOR)
			.setTitle(strategy.name)
			.setURL(url)
			.setDescription(`[View on BiggerHat](${url})`);

		const img = resolveImageUrl(strategy.image);
		if (img) embed.setImage(img);

		return embed;
	},
};
