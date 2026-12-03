const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const {
	apiSearch, apiDetail, pageUrl, multiResultEmbed,
} = require('../lib/api');
const { EMBED_COLOR } = require('../lib/constants');

module.exports = {
	name: 'action',
	aliases: [],
	description: 'Search for an action',
	autocompleteEndpoint: 'actions',
	slash: new SlashCommandBuilder()
		.setName('action')
		.setDescription('Search for an action')
		.addStringOption((opt) => opt.setName('query').setDescription('Action name to search for').setRequired(true).setAutocomplete(true))
		.addStringOption((opt) => opt.setName('type').setDescription('Filter by action type')
			.addChoices(
				{ name: 'Attack', value: 'attack' },
				{ name: 'Tactical', value: 'tactical' },
			)),
	async execute(search, options = {}) {
		const params = {};
		if (options.type) params.type = options.type;

		const results = await apiSearch('actions', search, params);
		if (!results.length) return null;

		if (results.length > 1) {
			return multiResultEmbed(search, results,
				(a) => `[${a.name}](${pageUrl(`/actions?name_search=${encodeURIComponent(a.name)}`)}) ${a.type_label ? ` (${a.type_label})` : ''}`);
		}

		const action = await apiDetail('actions', results[0]);
		const url = pageUrl(`/actions?name_search=${encodeURIComponent(action.name)}`);
		const fields = [];
		if (action.type_label || action.type) {
			fields.push({ name: 'Type', value: action.type_label || action.type, inline: true });
		}

		if (action.stat) {
			let statStr = `${action.stat}`;
			if (action.stat_modifier) statStr += ` +${action.stat_modifier}`;
			fields.push({ name: 'Stat', value: statStr, inline: true });
		}
		if (action.range != null) {
			const kind = action.range_type_label || action.range_type;
			fields.push({ name: 'Range', value: `${action.range}"${kind ? ` (${kind})` : ''}`, inline: true });
		}
		if (action.target_number) {
			fields.push({ name: 'TN', value: `${action.target_number}`, inline: true });
		}
		if (action.resisted_by_label) {
			fields.push({ name: 'Resisted By', value: action.resisted_by_label, inline: true });
		}
		if (action.damage != null) {
			fields.push({ name: 'Damage', value: `${action.damage}`, inline: true });
		}
		if (action.description) {
			fields.push({ name: 'Effect', value: action.description.slice(0, 1024) });
		}

		const embed = new EmbedBuilder()
			.setColor(EMBED_COLOR)
			.setTitle(`${action.name}${action.is_signature ? ' (Signature)' : ''}`)
			.setURL(url)
			.addFields(fields);

		if (action.triggers?.length) {
			const triggerText = action.triggers
				.map((t) => `**${t.name}** — ${t.description || ''}`.slice(0, 200))
				.join('\n');
			embed.addFields({ name: 'Triggers', value: triggerText.slice(0, 1024) });
		}

		return embed;
	},
};
