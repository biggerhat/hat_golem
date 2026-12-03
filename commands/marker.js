const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const {
	apiSearch, apiDetail, pageUrl, multiResultEmbed,
} = require('../lib/api');
const { ACCENT_COLOR } = require('../lib/constants');

module.exports = {
	name: 'marker',
	aliases: ['bmarker'],
	description: 'Look up marker size and traits',
	autocompleteEndpoint: 'markers',
	slash: new SlashCommandBuilder()
		.setName('marker')
		.setDescription('Look up marker size and traits')
		.addStringOption((opt) => opt.setName('query').setDescription('Marker name to search for').setRequired(true).setAutocomplete(true)),
	async execute(search) {
		const results = await apiSearch('markers', search);
		if (!results.length) return null;

		if (results.length > 1) {
			return multiResultEmbed(search, results,
				(m) => `${m.name} (${m.base_label || m.base + 'mm'})`);
		}

		const marker = await apiDetail('markers', results[0]);
		const fields = [
			{ name: 'Size', value: marker.base_label || `${marker.base}mm`, inline: true },
		];
		if (marker.description) fields.push({ name: 'Description', value: marker.description });
		if (marker.terrains?.length) {
			fields.push({
				name: 'Terrain Traits',
				value: marker.terrains.map((t) => t.name).join(', '),
			});
		}

		return new EmbedBuilder()
			.setColor(ACCENT_COLOR)
			.setTitle(marker.name)
			.setURL(pageUrl('/markers'))
			.addFields(fields);
	},
};
