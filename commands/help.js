const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { pageUrl } = require('../lib/api');
const { ACCENT_COLOR } = require('../lib/constants');

module.exports = {
	name: 'help',
	aliases: ['beta'],
	description: 'Show all available commands',
	ephemeral: true,
	noQuery: true,
	slash: new SlashCommandBuilder()
		.setName('help')
		.setDescription('Show all available Hat Gamin commands'),
	async execute() {
		return new EmbedBuilder()
			.setColor(ACCENT_COLOR)
			.setTitle('Hat Gamin Commands')
			.setThumbnail('https://biggerhat.net/storage/resources/February2021/y74FMx90qt3Lqlc7AtIW.png')
			.setDescription([
				`Hat Gamin was created by the team at [BiggerHat.Net](${pageUrl('/')}) and summoned to this server to retrieve Malifaux info!`,
				'',
				'**Game Data**',
				'`/mini <name>` — Search for a character/mini',
				'`/miniature <name>` — Search for a specific sculpt',
				'`/keyword <name>` — Look up a keyword and its characters',
				'`/upgrade <name>` — Search for a character upgrade',
				'`/crew <name>` — Search for a crew upgrade',
				'`/action <name>` — Search for an action',
				'`/ability <name>` — Search for an ability',
				'`/trigger <name>` — Search for a trigger',
				'`/spoiler <name>` — Look up cards that are revealed but not released yet (hidden behind spoiler tags)',
				'`/lore <name>` — Find the novellas, articles and broadcasts a piece of lore appears in',
				'',
				'**Encounter**',
				'`/scheme <name>` — Look up a scheme',
				'`/strategy <name>` — Look up a strategy',
				'`/marker <name>` — Look up marker size and traits',
				'`/token <name>` — Look up token info',
				'`/terrain <name>` — Search for a terrain trait',
				'',
				'**Crew Builder**',
				'`/crewbuild <share code or name>` — Show a public crew build',
				'',
				'**Collections & Media**',
				'`/faction <name>` — Show faction info',
				'`/package <name>` — Search for a product/box',
				'`/blueprint <name>` — Search for a sculpt/blueprint',
				'`/channel <name>` — Search for a media channel',
				'`/transmission <name>` — Search for videos & podcasts',
				'',
				'**Utility**',
				'`/ping` — Check bot latency',
				'`/help` — Show this message',
				'',
				'Prefer typing in chat? Mention me instead: `@Hat Gamin mini Coryphee`.',
			].join('\n'));
	},
};
