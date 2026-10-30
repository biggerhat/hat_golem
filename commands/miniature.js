const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { apiSearch, pageUrl, resolveImageUrl, multiResultEmbed } = require('../lib/api');
const { EMBED_COLOR } = require('../lib/constants');

module.exports = {
	name: 'miniature',
	aliases: [],
	description: 'Search for a specific miniature/sculpt',
	autocompleteEndpoint: 'miniatures',
	autocompleteNameField: 'display_name',
	slash: new SlashCommandBuilder()
		.setName('miniature')
		.setDescription('Search for a specific miniature/sculpt')
		.addStringOption((opt) => opt.setName('query').setDescription('Miniature name to search for').setRequired(true).setAutocomplete(true)),
	async execute(search) {
		const results = await apiSearch('miniatures', search);
		if (!results.length) return null;

		if (results.length > 1) {
			return multiResultEmbed(search, results,
				(m) => `[${m.display_name}](${pageUrl(`/characters/${m.slug}`)})${m.version_label ? ` (${m.version_label})` : ''}`);
		}

		const mini = results[0];
		const url = pageUrl(`/characters/${mini.slug}`);
		const embed = new EmbedBuilder()
			.setColor(EMBED_COLOR)
			.setTitle(mini.display_name)
			.setURL(url)
			.setDescription(`[View on BiggerHat](${url})`);

		if (mini.version_label) {
			embed.addFields({ name: 'Version', value: mini.version_label, inline: true });
		}

		const img = resolveImageUrl(mini.combination_image) || resolveImageUrl(mini.front_image);
		if (img) embed.setImage(img);

		return embed;
	},
};
