const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { apiSearch, pageUrl, resolveImageUrl, multiResultEmbed } = require('../lib/api');
const { EMBED_COLOR } = require('../lib/constants');

module.exports = {
	name: 'crew',
	aliases: ['bcrew'],
	description: 'Search for a crew upgrade',
	autocompleteEndpoint: 'upgrades',
	autocompleteParams: { domain: 'crew' },
	slash: new SlashCommandBuilder()
		.setName('crew')
		.setDescription('Search for a crew upgrade')
		.addStringOption((opt) => opt.setName('query').setDescription('Crew upgrade name to search for').setRequired(true).setAutocomplete(true)),
	async execute(search) {
		const results = await apiSearch('upgrades', search, { domain: 'crew' });
		if (!results.length) return null;

		if (results.length > 1) {
			return multiResultEmbed(search, results, (u) => {
				let line = `[${u.name}](${pageUrl(`/upgrades/${u.slug}`)})`;
				if (u.characters?.length) {
					line += '\n' + u.characters
						.map((c) => ` - [${c.display_name}](${pageUrl(`/characters/${c.slug}`)})`)
						.join('\n');
				}
				return line;
			});
		}

		const upgrade = results[0];
		const url = pageUrl(`/upgrades/${upgrade.slug}`);
		let description = `[${upgrade.name}](${url})\n`;
		if (upgrade.characters?.length) {
			description += upgrade.characters
				.map((c) => ` - [${c.display_name}](${pageUrl(`/characters/${c.slug}`)})`)
				.join('\n');
		}

		const embed = new EmbedBuilder()
			.setColor(EMBED_COLOR)
			.setTitle(upgrade.name)
			.setURL(url)
			.setDescription(description.slice(0, 4096));

		const img = resolveImageUrl(upgrade.combination_image) || resolveImageUrl(upgrade.front_image);
		if (img) embed.setImage(img);

		return embed;
	},
};
