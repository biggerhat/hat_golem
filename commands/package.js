const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const {
	apiSearch, apiDetail, pageUrl, multiResultEmbed,
} = require('../lib/api');
const { label } = require('../lib/text');
const { EMBED_COLOR } = require('../lib/constants');

module.exports = {
	name: 'package',
	aliases: ['box'],
	description: 'Search for a product/box',
	autocompleteEndpoint: 'packages',
	slash: new SlashCommandBuilder()
		.setName('package')
		.setDescription('Search for a product/box')
		.addStringOption((opt) => opt.setName('query').setDescription('Package name to search for').setRequired(true).setAutocomplete(true)),
	async execute(search) {
		const results = await apiSearch('packages', search);
		if (!results.length) return null;

		if (results.length > 1) {
			return multiResultEmbed(search, results,
				(p) => `[${p.name}](${pageUrl(`/packages/${p.slug}`)})${p.category_label || p.category ? ` — ${p.category_label || p.category}` : ''}`);
		}

		const pkg = await apiDetail('packages', results[0]);
		const url = pageUrl(`/packages/${pkg.slug}`);
		const fields = [];

		// Category is nullable on the API (packages without one), and Discord rejects empty field values.
		if (pkg.category_label || pkg.category) {
			fields.push({ name: 'Category', value: pkg.category_label || pkg.category, inline: true });
		}

		if (pkg.factions?.length) {
			fields.push({ name: 'Factions', value: pkg.factions.map(label).join(', '), inline: true });
		}
		if (pkg.released_at) {
			fields.push({ name: 'Released', value: pkg.released_at, inline: true });
		}
		if (pkg.characters?.length) {
			const chars = pkg.characters
				.map((c) => `[${c.display_name}](${pageUrl(`/characters/${c.slug}`)})`)
				.join(', ');
			fields.push({ name: 'Characters', value: chars.slice(0, 1024) });
		}
		if (pkg.store_links?.length) {
			const links = pkg.store_links
				.map((l) => `[${l.store_name}](${l.url})`)
				.join(' | ');
			fields.push({ name: 'Buy', value: links.slice(0, 1024) });
		}

		return new EmbedBuilder()
			.setColor(EMBED_COLOR)
			.setTitle(pkg.name)
			.setURL(url)
			.setDescription(`[View on BiggerHat](${url})`)
			.addFields(fields);
	},
};
