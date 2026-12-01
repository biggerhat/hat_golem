const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { apiSearch, pageUrl, multiResultEmbed, findExactMatch } = require('../lib/api');
const { EMBED_COLOR } = require('../lib/constants');

module.exports = {
	name: 'lore',
	aliases: [],
	description: 'Find the novellas, articles and broadcasts a piece of lore appears in',
	autocompleteEndpoint: 'lore',
	slash: new SlashCommandBuilder()
		.setName('lore')
		.setDescription('Find the novellas, articles and broadcasts a piece of lore appears in')
		.addStringOption((opt) => opt.setName('query').setDescription('Lore entry to search for').setRequired(true).setAutocomplete(true)),
	async execute(search) {
		const results = await apiSearch('lore', search);
		if (!results.length) return null;

		const entry = findExactMatch(results, search, ['name']) ?? (results.length === 1 ? results[0] : null);
		if (!entry) {
			return multiResultEmbed(search, results, (l) => `**${l.name}**${l.media?.length ? ` (${l.media.length} source${l.media.length === 1 ? '' : 's'})` : ''}`);
		}

		const embed = new EmbedBuilder()
			.setColor(EMBED_COLOR)
			.setTitle(entry.name)
			.setURL(pageUrl('/lore'));

		if (entry.media?.length) {
			const lines = entry.media.map((m) => {
				const label = m.type_label ? ` (${m.type_label})` : '';
				return m.link ? `[${m.name}](${m.link})${label}` : `${m.name}${label}`;
			});
			embed.addFields({ name: 'Appears in', value: lines.join('\n').slice(0, 1024) });
		}
		if (entry.characters?.length) {
			const lines = entry.characters.map((c) => `[${c.display_name}](${pageUrl(`/characters/${c.slug}`)})`);
			embed.addFields({ name: 'Characters', value: lines.join(', ').slice(0, 1024) });
		}
		if (!embed.data.fields?.length) embed.setDescription(`[Browse the lore index](${pageUrl('/lore')})`);

		return embed;
	},
};
