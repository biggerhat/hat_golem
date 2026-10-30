const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { apiSearch, pageUrl, multiResultEmbed } = require('../lib/api');
const { ACCENT_COLOR } = require('../lib/constants');

module.exports = {
	name: 'token',
	aliases: ['btoken'],
	description: 'Look up token info',
	autocompleteEndpoint: 'tokens',
	slash: new SlashCommandBuilder()
		.setName('token')
		.setDescription('Look up token info')
		.addStringOption((opt) => opt.setName('query').setDescription('Token name to search for').setRequired(true).setAutocomplete(true)),
	async execute(search) {
		const results = await apiSearch('tokens', search);
		if (!results.length) return null;

		if (results.length > 1) {
			return multiResultEmbed(search, results, (t) => t.name);
		}

		const tkn = results[0];
		return new EmbedBuilder()
			.setColor(ACCENT_COLOR)
			.setTitle(tkn.name)
			.setURL(pageUrl('/tokens'))
			.addFields({ name: 'Description', value: tkn.description || 'N/A' });
	},
};
