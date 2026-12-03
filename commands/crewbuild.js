const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { ApiError, apiSearch, apiFetch, multiResultEmbed } = require('../lib/api');
const { EMBED_COLOR } = require('../lib/constants');
const { escapeText, label } = require('../lib/text');

const SHARE_CODE = /^[A-Za-z0-9]{12}$/;

async function fetchBuild(code) {
	try {
		const data = await apiFetch(`/crews/${encodeURIComponent(code)}`);
		return data.data || data;
	}
	catch (err) {
		if (err instanceof ApiError && err.status === 404) return null;
		throw err;
	}
}

function buildEmbed(build) {
	const embed = new EmbedBuilder()
		.setColor(EMBED_COLOR)
		.setTitle(build.name || 'Crew build')
		.setURL(build.url);

	const header = [build.master && `**${escapeText(build.master)}**`, label(build.faction), build.encounter_size && `${build.encounter_size}ss`]
		.filter(Boolean).join(' · ');
	const parts = [header];
	if (build.members?.length) {
		parts.push(build.members.map((m) => `${escapeText(m.display_name)}${m.cost != null ? ` (${m.cost})` : ''}`).join('\n'));
	}
	const upgrades = (build.crew_upgrades || []).filter((u) => u.is_active !== false).map((u) => escapeText(u.name));
	if (upgrades.length) parts.push(`**Crew upgrades:** ${upgrades.join(', ')}`);
	if (build.user) parts.push(`Built by ${escapeText(build.user)}`);

	return embed.setDescription(parts.join('\n\n').slice(0, 4096));
}

module.exports = {
	name: 'crewbuild',
	aliases: ['build'],
	description: 'Show a public crew build from the BiggerHat crew builder (by share code or name)',
	slash: new SlashCommandBuilder()
		.setName('crewbuild')
		.setDescription('Show a public crew build from the BiggerHat crew builder')
		.addStringOption((opt) => opt.setName('query').setDescription('Share code, or part of the build name').setRequired(true)),
	async execute(search) {
		const term = search.trim();

		if (SHARE_CODE.test(term)) {
			const build = await fetchBuild(term);
			if (build) return buildEmbed(build);
		}

		const results = await apiSearch('crews', term);
		if (!results.length) return null;

		if (results.length > 1) {
			return multiResultEmbed(term, results,
				(b) => `[${escapeText(b.name)}](${b.url}) · ${escapeText(b.master || label(b.faction))} · \`${b.share_code}\``);
		}

		const build = await fetchBuild(results[0].share_code);
		return build ? buildEmbed(build) : null;
	},
};
