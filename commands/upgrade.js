const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { apiSearch, pageUrl, resolveImageUrl, multiResultEmbed } = require('../lib/api');
const { EMBED_COLOR } = require('../lib/constants');

module.exports = {
	name: 'upgrade',
	aliases: ['bupgrade'],
	description: 'Search for a character upgrade',
	autocompleteEndpoint: 'upgrades',
	autocompleteParams: { domain: 'character' },
	slash: new SlashCommandBuilder()
		.setName('upgrade')
		.setDescription('Search for a character upgrade')
		.addStringOption((opt) => opt.setName('query').setDescription('Upgrade name to search for').setRequired(true).setAutocomplete(true)),
	async execute(search) {
		const results = await apiSearch('upgrades', search, { domain: 'character' });
		if (!results.length) return null;

		if (results.length > 1) {
			return multiResultEmbed(search, results,
				(u) => `[${u.name}](${pageUrl(`/upgrades/${u.slug}`)})`);
		}

		const upgrade = results[0];
		const url = pageUrl(`/upgrades/${upgrade.slug}`);
		const embed = new EmbedBuilder()
			.setColor(EMBED_COLOR)
			.setTitle(upgrade.name)
			.setURL(url)
			.setDescription(`[View on BiggerHat](${url})`);

		const img = resolveImageUrl(upgrade.combination_image) || resolveImageUrl(upgrade.front_image);
		if (img) embed.setImage(img);

		return embed;
	},
};
