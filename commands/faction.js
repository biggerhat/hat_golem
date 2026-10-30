const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { apiFetch, pageUrl, resolveImageUrl } = require('../lib/api');
const { EMBED_COLOR } = require('../lib/constants');

const FACTION_COLORS = {
	arcanists: 0x0D6EAF,
	bayou: 0x6B8E23,
	guild: 0xDAA520,
	explorers_society: 0x2E8B57,
	neverborn: 0x6A0DAD,
	outcasts: 0x8B4513,
	resurrectionists: 0x2F4F4F,
	ten_thunders: 0xB22222,
};

const FACTION_CHOICES = [
	{ name: 'Arcanists', value: 'arcanists' },
	{ name: 'Bayou', value: 'bayou' },
	{ name: 'Guild', value: 'guild' },
	{ name: 'Explorers Society', value: 'explorers_society' },
	{ name: 'Neverborn', value: 'neverborn' },
	{ name: 'Outcasts', value: 'outcasts' },
	{ name: 'Resurrectionists', value: 'resurrectionists' },
	{ name: 'Ten Thunders', value: 'ten_thunders' },
];

module.exports = {
	name: 'faction',
	aliases: [],
	description: 'Show faction info',
	slash: new SlashCommandBuilder()
		.setName('faction')
		.setDescription('Show faction info')
		.addStringOption((opt) => opt.setName('query').setDescription('Faction name')
			.setRequired(true)
			.addChoices(...FACTION_CHOICES)),
	async execute(search) {
		const input = search.toLowerCase().replace(/[^a-z ]/g, '').trim();
		const match = FACTION_CHOICES.find((f) => {
			if (f.value === search.toLowerCase()) return true;
			const name = f.name.toLowerCase().replace(/[^a-z ]/g, '');
			const val = f.value.replace(/_/g, ' ');
			return name === input || val === input ||
				name.startsWith(input) || val.startsWith(input);
		});

		if (!match) {
			const list = FACTION_CHOICES.map((f) => f.name).join(', ');
			return new EmbedBuilder()
				.setColor(EMBED_COLOR)
				.setTitle('Unknown Faction')
				.setDescription(`Available factions: ${list}`);
		}

		const data = await apiFetch(`/factions/${match.value}`);
		const faction = data.data || data;
		const url = pageUrl(`/factions/${match.value}`);

		const embed = new EmbedBuilder()
			.setColor(FACTION_COLORS[match.value] || EMBED_COLOR)
			.setTitle(faction.label || match.name)
			.setURL(url)
			.setDescription(`[View on BiggerHat](${url})`);

		const logo = resolveImageUrl(faction.logo);
		if (logo) embed.setThumbnail(logo);

		if (faction.stats) {
			embed.addFields(
				{ name: 'Characters', value: `${faction.stats.characters}`, inline: true },
				{ name: 'Miniatures', value: `${faction.stats.miniatures}`, inline: true },
				{ name: 'Keywords', value: `${faction.stats.keywords}`, inline: true },
			);
		}

		return embed;
	},
};
