const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { apiSearch, apiDetail, multiResultEmbed } = require('../lib/api');
const { ACCENT_COLOR } = require('../lib/constants');

module.exports = {
	name: 'terrain',
	aliases: [],
	description: 'Search for a terrain trait',
	autocompleteEndpoint: 'terrains',
	slash: new SlashCommandBuilder()
		.setName('terrain')
		.setDescription('Search for a terrain trait')
		.addStringOption((opt) => opt.setName('query').setDescription('Terrain name to search for').setRequired(true).setAutocomplete(true)),
	async execute(search) {
		const results = await apiSearch('terrains', search);
		if (!results.length) return null;

		if (results.length > 1) {
			return multiResultEmbed(search, results, (t) => `**${t.name}**`);
		}

		const terrain = await apiDetail('terrains', results[0]);
		const fields = [];
		if (terrain.description) {
			fields.push({ name: 'Description', value: terrain.description.slice(0, 1024) });
		}
		if (terrain.markers?.length) {
			fields.push({
				name: 'Associated Markers',
				value: terrain.markers.map((m) => m.name).join(', '),
			});
		}

		return new EmbedBuilder()
			.setColor(ACCENT_COLOR)
			.setTitle(terrain.name)
			.addFields(fields);
	},
};
