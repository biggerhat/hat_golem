const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { apiSearch, pageUrl, multiResultEmbed } = require('../lib/api');
const { EMBED_COLOR } = require('../lib/constants');

module.exports = {
	name: 'ability',
	aliases: [],
	description: 'Search for an ability',
	autocompleteEndpoint: 'abilities',
	slash: new SlashCommandBuilder()
		.setName('ability')
		.setDescription('Search for an ability')
		.addStringOption((opt) => opt.setName('query').setDescription('Ability name to search for').setRequired(true).setAutocomplete(true)),
	async execute(search) {
		const results = await apiSearch('abilities', search);
		if (!results.length) return null;

		if (results.length > 1) {
			return multiResultEmbed(search, results,
				(a) => `[${a.name}](${pageUrl(`/abilities?name_search=${encodeURIComponent(a.name)}`)})`);
		}

		const ability = results[0];
		const url = pageUrl(`/abilities?name_search=${encodeURIComponent(ability.name)}`);
		const fields = [];
		if (ability.description) {
			fields.push({ name: 'Description', value: ability.description.slice(0, 1024) });
		}
		if (ability.costs_stone) {
			fields.push({ name: 'Soulstone Cost', value: 'Yes', inline: true });
		}

		return new EmbedBuilder()
			.setColor(EMBED_COLOR)
			.setTitle(ability.name)
			.setURL(url)
			.addFields(fields);
	},
};
