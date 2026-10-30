require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { REST, Routes } = require('discord.js');

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.DISCORD_CLIENT_ID;

if (!token || !clientId) {
	console.error('DISCORD_TOKEN and DISCORD_CLIENT_ID are required in .env');
	process.exit(1);
}

const commands = [];
const commandFiles = fs.readdirSync(path.join(__dirname, 'commands')).filter((f) => f.endsWith('.js'));

for (const file of commandFiles) {
	const cmd = require(`./commands/${file}`);
	if (cmd.slash) {
		commands.push(cmd.slash.toJSON());
	}
}

const rest = new REST().setToken(token);

(async () => {
	try {
		console.log(`Registering ${commands.length} slash commands...`);
		await rest.put(Routes.applicationCommands(clientId), { body: commands });
		console.log('Slash commands registered successfully.');
	}
	catch (err) {
		console.error('Failed to register slash commands:', err);
	}
	process.exit(0);
})();
