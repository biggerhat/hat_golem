// Require the necessary discord.js classes
const { Client, Events, GatewayIntentBits, SlashCommandBuilder, Message, EmbedBuilder} = require('discord.js');
const fetch = require('node-fetch');
const { prefix, token } = require('./config.json');
const querystring = require('querystring');

// Create a new client instance
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] });

// When the client is ready, run this code (only once).
// The distinction between `client: Client<boolean>` and `readyClient: Client<true>` is important for TypeScript developers.
// It makes some properties non-nullable.
client.once(Events.ClientReady, readyClient => {
    console.log(`Ready! Logged in as ${readyClient.user.tag}`);
    client.user.setUsername('Hat Gamin');
});

const optionalCommandPrefix = "--";

client.on(Events.MessageCreate, async message => {
    if (!message.content.startsWith(prefix) || message.author.bot) return;

    const args = message.content.toLowerCase().slice(prefix.length).trim().split(/ +/);
    const command = args.shift().toLowerCase();

    if (command === 'bmini' || command === 'mini') {
        if (!args.length) {
            return message.channel.send('You need to supply a search term!');
        }

        const query = querystring.stringify({name: args.join(' ')});

        const url = `https://biggerhat.net/api/characters?${query}`;

        const list = await fetch(`${url}`).then(response => response.json());

        if (!list.length) {
            return message.channel.send(`No results found for "**${args.join(' ')}**".`);
        }
        const [mini] = list;

        if (list.length > 1) {
            const embed = new EmbedBuilder()
                .setColor('#000000')
                .setTitle(`Multiple Results for "${args.join(' ')}"`);
            description = ``;
            for (let i = 0; i < list.length; i++) {
                description += `${list[i].display_name} \n`;

                embed.setDescription(description);
            }
            return message.channel.send({embeds: [embed]});
        }

        const embed = new EmbedBuilder()
            .setColor('#000000')
            .setTitle(`${mini.display_name}`)
            .setImage(`https://biggerhat.net/storage/${mini.combination_image}`);
        return message.channel.send({embeds: [embed]});
    } else if (command === 'bkeyword' || command === 'keyword') {
        if (!args.length) {
            return message.channel.send('You need to supply a search term!');
        }

        const query = querystring.stringify({name: args.join(' ')});

        const url = `https://beta.biggerhat.net/api/v1/keywords?${query}`;

        const list = await fetch(`${url}`).then(response => response.json());

        if (!list.length) {
            return message.channel.send(`No results found for "**${args.join(' ')}**".`);
        }
        const [keyword] = list;

        if (list.length > 1) {
            const embed = new EmbedBuilder()
                .setColor('#000000')
                .setTitle(`Multiple Results for "${args.join(' ')}"`);
            let description = ``;
            for (let i = 0; i < list.length; i++) {
                description += `[${list[i].name}](https://beta.biggerhat.net/keywords/${list[i].slug}) \n`;
            }
            embed.setDescription(description);
            return message.channel.send({embeds: [embed]});
        }

        const embed = new EmbedBuilder()
            .setColor('#000000')
            .setTitle(`${keyword.name}`);
        let description = ``;
        for (let i = 0; i < keyword.characters.length; i++) {
            description += `[${keyword.characters[i].display_name}](https://beta.biggerhat.net/characters/${keyword.characters[i].slug}) \n`;
        }
        description += `\n [${keyword.name} Page](https://beta.biggerhat.net/keywords/${keyword.slug})`
        embed.setDescription(description);

        return message.channel.send({embeds: [embed]});
    } else if (command === 'bupgrade' || command === 'upgrade') {
        if (!args.length) {
            return message.channel.send('You need to supply a search term!');
        }

        const query = querystring.stringify({name: args.join(' ')});

        const url = `https://beta.biggerhat.net/api/upgrades?${query}`;

        const list = await fetch(`${url}`).then(response => response.json());

        if (!list.length) {
            return message.channel.send(`No results found for "**${args.join(' ')}**".`);
        }
        const [upgrade] = list;

        if (list.length > 1) {
            const embed = new EmbedBuilder()
                .setColor('#000000')
                .setTitle(`Multiple Results for "${args.join(' ')}"`);
            description = ``;
            for (let i = 0; i < list.length; i++) {
                description += `${list[i].name} \n`;

                embed.setDescription(description);
            }
            return message.channel.send({embeds: [embed]});
        }

        const embed = new EmbedBuilder()
            .setColor('#000000')
            .setTitle(`${upgrade.name}`)
            .setImage(`https://beta.biggerhat.net/storage/${upgrade.combination_image}`);
        return message.channel.send({embeds: [embed]});
    } else if (command === 'bcrew' || command === 'crew') {
        if (!args.length) {
            return message.channel.send('You need to supply a search term!');
        }

        const query = querystring.stringify({name: args.join(' ')});

        const url = `https://biggerhat.net/api/upgrades/crew?${query}`;

        const list = await fetch(`${url}`).then(response => response.json());

        if (!list.length) {
            return message.channel.send(`No results found for "**${args.join(' ')}**".`);
        }
        const [upgrade] = list;

        if (list.length > 1) {
            const embed = new EmbedBuilder()
                .setColor('#000000')
                .setTitle(`Multiple Results for "${args.join(' ')}"`);
            let description = ``;
            for (let i = 0; i < list.length; i++) {
                description += `[${list[i].name}](${list[i].view}) \n`;
                list[i].masters.forEach(function (master) {
                    description += ` - [${master.display_name}](${master.view}) \n`;
                });

                embed.setDescription(description);
            }
            return message.channel.send({embeds: [embed]});
        }

        let description = ``;
        description += `[${upgrade.name}](${upgrade.view}) \n`;
        upgrade.masters.forEach(function (master) {
            description += ` - [${master.display_name}](${master.view}) \n`;
        });

        const embed = new EmbedBuilder()
            .setColor('#000000')
            .setTitle(`${upgrade.name}`)
            .setImage(`${upgrade.combination_image}`)
            .setDescription(description);
        return message.channel.send({embeds: [embed]});
    } else if (command === 'bscheme' || command === 'scheme') {
        if (!args.length) {
            return message.channel.send('You need to supply a search term!');
        }

        const query = querystring.stringify({name: args.join(' ')});

        const url = `https://beta.biggerhat.net/api/schemes?${query}`;

        const list = await fetch(`${url}`).then(response => response.json());

        if (!list.length) {
            return message.channel.send(`No results found for "**${args.join(' ')}**".`);
        }
        const [scheme] = list;

        if (list.length > 1) {
            const embed = new EmbedBuilder()
                .setColor('#000000')
                .setTitle(`Multiple Results for "${args.join(' ')}"`);
            description = ``;
            for (let i = 0; i < list.length; i++) {
                description += `${list[i].name} \n`;

                embed.setDescription(description);
            }
            return message.channel.send({embeds: [embed]});
        }

        const embed = new EmbedBuilder()
            .setColor('#000000')
            .setTitle(`${scheme.name}`)
            .setImage(`https://beta.biggerhat.net/storage/${scheme.image}`);
        return message.channel.send({embeds: [embed]});
    } else if (command === 'bstrategy' || command === 'strategy') {
        if (!args.length) {
            return message.channel.send('You need to supply a search term!');
        }

        const query = querystring.stringify({name: args.join(' ')});

        const url = `https://beta.biggerhat.net/api/strategies?${query}`;

        const list = await fetch(`${url}`).then(response => response.json());

        if (!list.length) {
            return message.channel.send(`No results found for "**${args.join(' ')}**".`);
        }
        const [strategy] = list;

        if (list.length > 1) {
            const embed = new EmbedBuilder()
                .setColor('#000000')
                .setTitle(`Multiple Results for "${args.join(' ')}"`);
            description = ``;
            for (let i = 0; i < list.length; i++) {
                description += `${list[i].name} \n`;

                embed.setDescription(description);
            }
            return message.channel.send({embeds: [embed]});
        }

        const embed = new EmbedBuilder()
            .setColor('#000000')
            .setTitle(`${strategy.name}`)
            .setImage(`https://beta.biggerhat.net/storage/${strategy.image}`);
        return message.channel.send({embeds: [embed]});
    }
    else if (command === 'bmarker' || command === 'marker') {
        if (!args.length) {
            return message.channel.send('You need to supply a search term!');
        }

        const query = querystring.stringify({name: args.join(' ')});

        const url = `https://beta.biggerhat.net/api/markers?${query}`;

        const list = await fetch(`${url}`).then(response => response.json());

        if (!list.length) {
            return message.channel.send(`No results found for "**${args.join(' ')}**".`);
        }

        const [marker] = list;

        const embed = new EmbedBuilder()
            .setColor('#685A2D')
            .setTitle(`${marker.name}`)
            .addFields(
                {name: 'Size', value: `${marker.base}mm`},
                {name: 'Description:', value: `${marker.description}`});
        return message.channel.send({embeds: [embed]});
    } else if (command === 'btoken' || command === 'token') {
        if (!args.length) {
            return message.channel.send('You need to supply a search term!');
        }

        const query = querystring.stringify({name: args.join(' ')});

        const url = `https://beta.biggerhat.net/api/tokens?${query}`;

        const list = await fetch(`${url}`).then(response => response.json());

        if (!list.length) {
            return message.channel.send(`No results found for "**${args.join(' ')}**".`);
        }

        const [token] = list;

        const embed = new EmbedBuilder()
            .setColor('#685A2D')
            .setTitle(`${token.name}`)
            .addFields(
                {name: 'Description:', value: `${token.description}`});
        return message.channel.send({embeds: [embed]});
    } else if (command === "botstats") {
        let serverCount = client.guilds.cache.size;
        return message.channel.send("Servers Used In: " + serverCount);
    }
    else if (command === 'beta') {
        const embed = new EmbedBuilder()
            .setColor('#685A2D')
            .setTitle('Help for Hat Gamin Beta Testing Commands')
            .setThumbnail('https://biggerhat.net/storage/resources/February2021/y74FMx90qt3Lqlc7AtIW.png')
            .setDescription('Hat Gamin was created by the team at BiggerHat.Net and summoned to this server to retrieve Malifaux info! \n Here\'s the Commands:\n **!bmini <name>** : Returns a particular mini or a list of minis with similar names. \n **!bupgrade <name>** : Returns a particular upgrade or a list of upgrades with similar names. \n **!bmarker <name>** : Returns the size and traits of any particular Marker. \n **!btoken <name>** : Returns all information about a particular token. \n **!bscheme <name>** : Returns image of any particular scheme. \n **!bstrategy <name>** : Returns image of any particular strategy. \n Thank you for using Hat Gamin and Enjoy!');
        return message.channel.send({embeds: [embed]});
    }
});

client.login(token).catch(console.error);
