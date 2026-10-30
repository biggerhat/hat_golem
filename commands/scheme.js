const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { apiSearch, pageUrl, resolveImageUrl, multiResultEmbed } = require('../lib/api');
const { EMBED_COLOR } = require('../lib/constants');

module.exports = {
	name: 'scheme',
	aliases: ['bscheme'],
	description: 'Look up a scheme',
	autocompleteEndpoint: 'schemes',
	slash: new SlashCommandBuilder()
		.setName('scheme')
		.setDescription('Look up a scheme')
		.addStringOption((opt) => opt.setName('query').setDescription('Scheme name to search for').setRequired(true).setAutocomplete(true)),
	async execute(search) {
		const results = await apiSearch('schemes', search);
		if (!results.length) return null;

		if (results.length > 1) {
			return multiResultEmbed(search, results,
				(s) => `[${s.name}](${pageUrl(`/schemes/${s.slug}`)})`);
		}

		const scheme = results[0];
		const url = pageUrl(`/schemes/${scheme.slug}`);
		const embed = new EmbedBuilder()
			.setColor(EMBED_COLOR)
			.setTitle(scheme.name)
			.setURL(url)
			.setDescription(`[View on BiggerHat](${url})`);

		const img = resolveImageUrl(scheme.image);
		if (img) embed.setImage(img);

		return embed;
	},
};
