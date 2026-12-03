const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const {
	apiSearch, apiDetail, pageUrl, multiResultEmbed,
} = require('../lib/api');
const { EMBED_COLOR } = require('../lib/constants');

module.exports = {
	name: 'trigger',
	aliases: [],
	description: 'Search for a trigger',
	autocompleteEndpoint: 'triggers',
	slash: new SlashCommandBuilder()
		.setName('trigger')
		.setDescription('Search for a trigger')
		.addStringOption((opt) => opt.setName('query').setDescription('Trigger name to search for').setRequired(true).setAutocomplete(true)),
	async execute(search) {
		const results = await apiSearch('triggers', search);
		if (!results.length) return null;

		if (results.length > 1) {
			return multiResultEmbed(search, results,
				(t) => `[${t.name}](${pageUrl(`/triggers?name_search=${encodeURIComponent(t.name)}`)})`);
		}

		const trigger = await apiDetail('triggers', results[0]);
		const url = pageUrl(`/triggers?name_search=${encodeURIComponent(trigger.name)}`);
		const fields = [];
		if (trigger.description) {
			fields.push({ name: 'Description', value: trigger.description.slice(0, 1024) });
		}
		if (trigger.stone_cost) {
			fields.push({ name: 'Soulstone Cost', value: `${trigger.stone_cost}`, inline: true });
		}
		if (trigger.actions?.length) {
			const actions = trigger.actions
				.map((a) => `[${a.name}](${pageUrl(`/actions?name_search=${encodeURIComponent(a.name)}`)})`)
				.join(', ');
			fields.push({
				name: 'Used By',
				value: actions.slice(0, 1024),
			});
		}

		return new EmbedBuilder()
			.setColor(EMBED_COLOR)
			.setTitle(trigger.name)
			.setURL(url)
			.addFields(fields);
	},
};
