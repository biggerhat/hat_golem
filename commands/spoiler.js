const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { apiSearch, pageUrl, multiResultEmbed } = require('../lib/api');
const { ACCENT_COLOR } = require('../lib/constants');
const { escapeText } = require('../lib/text');

/**
 * What a spoiler lookup can find. `include=spoiler` asks the API to add content that has been revealed but is not released yet;
 * everything else the bot does is released-only, so a spoiler never shows up in a channel by accident.
 */
const KINDS = {
	character: {
		label: 'Character',
		endpoint: 'characters',
		name: (i) => i.display_name,
		url: (i) => pageUrl(`/characters/${i.slug}`),
		facts: (i) => [i.faction_label || i.faction, i.station_label || i.station, i.cost != null ? `${i.cost}ss` : null],
	},
	upgrade: { label: 'Upgrade', endpoint: 'upgrades', name: (i) => i.name, url: (i) => pageUrl(`/upgrades/${i.slug}`) },
	keyword: { label: 'Keyword', endpoint: 'keywords', name: (i) => i.name, url: (i) => pageUrl(`/keywords/${i.slug}`), text: (i) => i.description },
	action: { label: 'Action', endpoint: 'actions', name: (i) => i.name, url: (i) => pageUrl(`/actions?name_search=${encodeURIComponent(i.name)}`), text: (i) => i.description },
	ability: { label: 'Ability', endpoint: 'abilities', name: (i) => i.name, url: (i) => pageUrl(`/abilities?name_search=${encodeURIComponent(i.name)}`), text: (i) => i.description },
	trigger: { label: 'Trigger', endpoint: 'triggers', name: (i) => i.name, url: (i) => pageUrl(`/triggers?name_search=${encodeURIComponent(i.name)}`), text: (i) => i.description },
	marker: { label: 'Marker', endpoint: 'markers', name: (i) => i.name, url: () => pageUrl('/markers'), text: (i) => i.description },
	token: { label: 'Token', endpoint: 'tokens', name: (i) => i.name, url: () => pageUrl('/tokens'), text: (i) => i.description },
};

/** With no type given, look in the places a new reveal usually shows up. Each kind is one API request, so keep this short. */
const DEFAULT_KINDS = ['character', 'upgrade', 'keyword'];

/** Hide text behind Discord's spoiler tags. Pipes inside the text are escaped so it cannot end the spoiler early. */
const hide = (text) => `||${escapeText(text).replace(/\n/g, ' ')}||`;

function lineFor({ kind, item }) {
	const def = KINDS[kind];
	return `||${def.label} · [${escapeText(def.name(item))}](${def.url(item)})||`;
}

module.exports = {
	name: 'spoiler',
	aliases: ['bspoiler'],
	description: 'Look up revealed-but-unreleased cards (hidden behind spoiler tags)',
	slash: new SlashCommandBuilder()
		.setName('spoiler')
		.setDescription('Look up revealed-but-unreleased cards. The answer is hidden behind spoiler tags')
		.addStringOption((opt) => opt.setName('query').setDescription('Name to search for').setRequired(true))
		.addStringOption((opt) => opt.setName('type').setDescription('What to look in (default: characters, upgrades and keywords)')
			.addChoices(...Object.entries(KINDS).map(([value, def]) => ({ name: def.label, value })))),
	async execute(search, options = {}) {
		const kinds = KINDS[options.type] ? [options.type] : DEFAULT_KINDS;

		const found = (await Promise.all(kinds.map(async (kind) => {
			const results = await apiSearch(KINDS[kind].endpoint, search, { include: 'spoiler' });
			return results.filter((item) => item.release_status === 'spoiler').map((item) => ({ kind, item }));
		}))).flat();

		if (!found.length) return null;

		if (found.length > 1) {
			return multiResultEmbed(search, found, lineFor);
		}

		const { kind, item } = found[0];
		const def = KINDS[kind];
		const facts = (def.facts?.(item) || []).filter(Boolean);
		const text = def.text?.(item);

		const lines = [`${hide(`${def.label}: ${def.name(item)}`)}`];
		if (facts.length) lines.push(hide(facts.join(' · ')));
		if (text) lines.push(hide(String(text).slice(0, 900)));
		lines.push(`||[View on BiggerHat](${def.url(item)})||`);

		return new EmbedBuilder()
			.setColor(ACCENT_COLOR)
			.setTitle('Spoiler')
			.setDescription(lines.join('\n').slice(0, 4096))
			.setFooter({ text: 'Revealed but not released yet. Tap the black bars to read.' });
	},
};
