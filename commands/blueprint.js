const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const {
	apiSearch, apiDetail, pageUrl, resolveImageUrl, multiResultEmbed,
} = require('../lib/api');
const { label } = require('../lib/text');
const { EMBED_COLOR } = require('../lib/constants');

module.exports = {
	name: 'blueprint',
	aliases: [],
	description: 'Search for a sculpt/blueprint',
	autocompleteEndpoint: 'blueprints',
	slash: new SlashCommandBuilder()
		.setName('blueprint')
		.setDescription('Search for a sculpt/blueprint')
		.addStringOption((opt) => opt.setName('query').setDescription('Blueprint name to search for').setRequired(true).setAutocomplete(true)),
	async execute(search) {
		const results = await apiSearch('blueprints', search);
		if (!results.length) return null;

		if (results.length > 1) {
			return multiResultEmbed(search, results, (b) => `**${b.name}**`);
		}

		const bp = await apiDetail('blueprints', results[0], 'id');
		const fields = [];

		if (bp.sculpt_version) {
			fields.push({ name: 'Version', value: label(bp.sculpt_version), inline: true });
		}
		if (bp.published_at) {
			fields.push({ name: 'Published', value: bp.published_at, inline: true });
		}
		if (bp.characters?.length) {
			const chars = bp.characters
				.map((c) => `[${c.display_name}](${pageUrl(`/characters/${c.slug}`)})`)
				.join(', ');
			fields.push({ name: 'Characters', value: chars.slice(0, 1024) });
		}

		const embed = new EmbedBuilder()
			.setColor(EMBED_COLOR)
			.setTitle(bp.name)
			.setURL(pageUrl('/blueprints'))
			.addFields(fields);

		const img = resolveImageUrl(bp.image_url);
		if (img) embed.setImage(img);

		return embed;
	},
};
