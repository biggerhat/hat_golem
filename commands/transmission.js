const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { apiSearch, pageUrl, multiResultEmbed } = require('../lib/api');
const { EMBED_COLOR } = require('../lib/constants');

module.exports = {
	name: 'transmission',
	aliases: [],
	description: 'Search for videos, podcasts, and articles',
	autocompleteEndpoint: 'transmissions',
	autocompleteNameField: 'title',
	slash: new SlashCommandBuilder()
		.setName('transmission')
		.setDescription('Search for videos, podcasts, and articles')
		.addStringOption((opt) => opt.setName('query').setDescription('Transmission title to search for').setRequired(true).setAutocomplete(true)),
	async execute(search) {
		const results = await apiSearch('transmissions', search);
		if (!results.length) return null;

		if (results.length > 1) {
			return multiResultEmbed(search, results, (t) => {
				const label = t.transmission_type_label || t.transmission_type || '';
				const link = t.url ? `[${t.title}](${t.url})` : `**${t.title}**`;
				return `${link}${label ? ` (${label})` : ''}`;
			});
		}

		const tx = results[0];
		const fields = [];

		if (tx.transmission_type_label) {
			fields.push({ name: 'Type', value: tx.transmission_type_label, inline: true });
		}
		if (tx.content_type_label) {
			fields.push({ name: 'Content', value: tx.content_type_label, inline: true });
		}
		if (tx.release_date) {
			fields.push({ name: 'Released', value: tx.release_date, inline: true });
		}
		if (tx.channel) {
			fields.push({
				name: 'Channel',
				value: `[${tx.channel.name}](${pageUrl(`/channels/${tx.channel.slug}`)})`,
				inline: true,
			});
		}
		if (tx.description) {
			fields.push({ name: 'Description', value: tx.description.slice(0, 1024) });
		}

		const embed = new EmbedBuilder()
			.setColor(EMBED_COLOR)
			.setTitle(tx.title);

		if (tx.url) embed.setURL(tx.url);
		if (fields.length) embed.addFields(fields);

		return embed;
	},
};
