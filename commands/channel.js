const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { apiSearch, pageUrl, resolveImageUrl, multiResultEmbed } = require('../lib/api');
const { EMBED_COLOR } = require('../lib/constants');

module.exports = {
	name: 'channel',
	aliases: [],
	description: 'Search for a media channel',
	autocompleteEndpoint: 'channels',
	slash: new SlashCommandBuilder()
		.setName('channel')
		.setDescription('Search for a media channel')
		.addStringOption((opt) => opt.setName('query').setDescription('Channel name to search for').setRequired(true).setAutocomplete(true)),
	async execute(search) {
		const results = await apiSearch('channels', search);
		if (!results.length) return null;

		if (results.length > 1) {
			return multiResultEmbed(search, results,
				(c) => `[${c.name}](${pageUrl(`/channels/${c.slug}`)})`);
		}

		const ch = results[0];
		const url = pageUrl(`/channels/${ch.slug}`);
		const fields = [];

		if (ch.description) {
			fields.push({ name: 'Description', value: ch.description.slice(0, 1024) });
		}
		if (ch.transmissions_count != null) {
			fields.push({ name: 'Transmissions', value: `${ch.transmissions_count}`, inline: true });
		}

		const embed = new EmbedBuilder()
			.setColor(EMBED_COLOR)
			.setTitle(ch.name)
			.setURL(url)
			.addFields(fields);

		const img = resolveImageUrl(ch.image_url);
		if (img) embed.setThumbnail(img);

		return embed;
	},
};
