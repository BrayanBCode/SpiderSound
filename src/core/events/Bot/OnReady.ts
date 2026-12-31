import { Client, EmbedBuilder } from "discord.js";
import { config } from "../../config.js";
import { initDevNotifier, notifyDev } from "../../client/devNotifier.js";
import { DiscordTransport } from "../../client/discordLogs.js";
import { updatePresence } from "../../client/presence.js";
import { DEvent } from "../../classes/events/DEvent.js"
import logger from "../../client/logger.js";
import { BClient } from "../../client/BClient.js";
import { registerSlashCommands } from "../../handler/command/slashCommandHandler.js";
import pkg from "../../../../package.json" with { type: "json" };

export default class Ready extends DEvent<'clientReady'> {
    constructor() {
        super('clientReady', { once: true });
    }

    async execute(BClient: BClient, client: Client<true>): Promise<void> {
        logger.info(`Bot ${client.user.displayName} v${pkg.version} Online`);
        logger.info(`[Servidores] En ${client.guilds.cache.size} servidores (este shard): ${client.guilds.cache.map(g => g.name).join(", ")}`);

        initDevNotifier(client);
        // Desde acá los warn y error también llegan a #notificaciones-bot
        logger.add(new DiscordTransport());
        await updatePresence(client);
        // Antes de Lavalink: al reanudar la música ya se manda el mensaje del reproductor
        await BClient.playerEmojis.load(client.application.emojis);
        BClient.music.init(config.discord.clientId);

        // Se espera: los comandos se cargan acá y el aviso de abajo los cuenta
        await registerSlashCommands(BClient);

        logger.info(`Comandos Slash Registrados`);

        notifyDev(new EmbedBuilder()
            .setTitle("🟢 Bot en línea")
            .setColor("Green")
            .setDescription(`**${client.guilds.cache.size}** servidores en este shard · **${BClient.slashCommands.size}** comandos · v${pkg.version} · Bun ${Bun.version}`));

    }

}