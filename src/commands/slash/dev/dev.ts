import { AttachmentBuilder, ChatInputCommandInteraction, InteractionContextType, MessageFlags } from "discord.js";
import { SlashCommand } from "../../../core/classes/SlashCommand.js";
import { BClient } from "../../../core/client/BClient.js";
import logger from "../../../core/client/logger.js";
import { config } from "../../../core/config.js";
import { envSecrets, formatMB, formatUptime, fitLines, listeningLine, redactSecrets, tailLines } from "../../../core/dev/devTools.js";
import { isLeavingSoon } from "../../../core/events/Bot/voiceStateUpdate.js";
import { EmptyEmbed } from "../../../utils/messages.js";
import pkg from "../../../../package.json" with { type: "json" };

// Solo se registra en los servidores de discord.devGuildId (ver slashCommandHandler) y solo lo usan ownerId y devIds.
// La respuesta es visible en el canal (decidido 2026-12-08): usarlo en #notificaciones-bot, que es privado.

const LOG_FILES = { todos: "logs/combined.log", error: "logs/error.log" } as const;
/** Hasta acá va como texto en el mensaje (límite 2000, menos el bloque de código); si no, como archivo */
const INLINE_MAX = 1900;
/**
 * Lo que entra en la descripción de un embed (4096) con margen para el título de la lista y el "y N más".
 * El embed entero tiene tope de 6000: con esto más los campos (~500) queda lejos.
 */
const LISTENING_MAX = 3900;

/** Dos renglones por servidor con reproductor de este shard */
function listeningLines(client: BClient): string[] {
    return client.music.players.all.map(player => {
        const guild = client.getGuild(player.guildId);
        const channel = guild?.channels.cache.get(player.voiceChannelId);
        const listeners = channel?.isVoiceBased() ? channel.members.filter(m => !m.user.bot).size : 0;
        const track = player.current;
        return listeningLine({
            guild: guild?.name ?? player.guildId,
            leaving: isLeavingSoon(player.guildId),
            paused: player.paused,
            playing: player.playing,
            listeners,
            queue: player.queue.size,
            volume: player.volume,
            loop: String(player.loop ?? "off"),
            track: track ? { title: track.title, author: track.author, position: track.position, duration: track.duration, isStream: track.isStream } : undefined,
        });
    });
}

async function logs(inter: ChatInputCommandInteraction<"cached">) {
    const count = inter.options.getInteger("cantidad") ?? 30;
    const level = (inter.options.getString("nivel") ?? "todos") as keyof typeof LOG_FILES;
    const file = Bun.file(LOG_FILES[level]);

    if (!await file.exists()) return inter.reply({ content: `No existe \`${LOG_FILES[level]}\` todavía.` });

    const text = redactSecrets(tailLines(await file.text(), count).join("\n"), envSecrets());
    if (!text) return inter.reply({ content: `\`${LOG_FILES[level]}\` está vacío.` });

    const header = `Últimas ${count} líneas de \`${LOG_FILES[level]}\``;
    if (text.length <= INLINE_MAX) return inter.reply({ content: `${header}\n\`\`\`\n${text}\n\`\`\`` });
    return inter.reply({
        content: header,
        files: [new AttachmentBuilder(Buffer.from(text), { name: `${level}.log` })],
    });
}

async function status(client: BClient, inter: ChatInputCommandInteraction<"cached">) {
    // Los servidores de todos los shards; sin sharding, los de este
    const perShard = await client.shard?.fetchClientValues("guilds.cache.size").catch(() => undefined) as number[] | undefined;
    const guilds = perShard ? perShard.reduce((a, b) => a + b, 0) : client.guilds.cache.size;

    const nodes = [...client.music.nodes.nodes.values()].map(node => {
        if (!node.connected) return `🔴 **${node.identifier}** desconectado`;
        const stats = node.stats;
        return `🟢 **${node.identifier}** · ${stats?.playingPlayers ?? 0}/${stats?.players ?? 0} reproduciendo · ` +
            `prendido ${formatUptime((stats?.uptime ?? 0) / 1000)} · memoria ${formatMB(stats?.memory?.used ?? 0)}`;
    });

    const lines = listeningLines(client);
    const { text, hidden } = fitLines(lines, LISTENING_MAX);
    const listening = !lines.length ? "Nadie escuchando ahora."
        : text + (hidden ? `\n\n… y ${hidden} más (lista completa en el archivo)` : "");

    const embed = EmptyEmbed()
        .setTitle("📊 Estado del bot")
        .setColor("Blue")
        .setDescription(`**🎧 Escuchando ahora (este shard): ${lines.length}**\n\n${listening}`)
        .addFields(
            { name: "Versión", value: `v${pkg.version} · Bun ${Bun.version}`, inline: true },
            { name: "Prendido", value: formatUptime(process.uptime()), inline: true },
            { name: "Memoria", value: formatMB(process.memoryUsage().rss), inline: true },
            { name: "Servidores", value: `${guilds}${client.shard ? ` (shard ${client.shard.ids[0]}: ${client.guilds.cache.size})` : ""}`, inline: true },
            { name: "Gateway", value: `${client.ws.ping} ms`, inline: true },
            { name: "Lavalink", value: (nodes.join("\n") || "Sin nodos").slice(0, 1024) }, // tope de un campo
        );
    // Si no entran todos los servidores en el embed, la lista completa va como archivo
    const files = hidden ? [new AttachmentBuilder(Buffer.from(lines.join("\n\n")), { name: "escuchando.txt" })] : [];
    return inter.reply({ embeds: [embed], files });
}

export default new SlashCommand()
    .setName("dev")
    .setDescription("Herramientas de los desarrolladores del bot")
    .setCategory("Dev")
    .setExecute(async (client, inter) => {
        const { ownerId, devIds, devGuildIds } = config.discord;
        const isDev = inter.user.id === ownerId || devIds.includes(inter.user.id);
        if (!isDev || !devGuildIds.includes(inter.guildId)) {
            logger.warn(`[/dev] Intento de ${inter.user.username} (${inter.user.id}) en ${inter.guildId}: no es dev o no es un servidor del dev`);
            return inter.reply({ content: "Este comando es solo para los desarrolladores del bot.", flags: MessageFlags.Ephemeral });
        }

        const sub = inter.options.getSubcommand();
        logger.info(`[/dev] ${inter.user.username} usó /dev ${sub}`);
        if (sub === "logs") return logs(inter);
        return status(client, inter);
    })
    // Visible para todos en los servidores del dev (los socios pueden no ser administradores):
    // lo que lo protege es el filtro por ownerId y devIds al ejecutar
    .setContexts(InteractionContextType.Guild)
    .addSubcommand(sub => sub
        .setName("logs")
        .setDescription("Últimas líneas de los logs del bot")
        .addIntegerOption(opt => opt.setName("cantidad").setDescription("Cuántas líneas (por defecto 30)").setMinValue(1).setMaxValue(500))
        .addStringOption(opt => opt.setName("nivel").setDescription("Qué log (por defecto todos)")
            .addChoices({ name: "todos", value: "todos" }, { name: "error", value: "error" })))
    .addSubcommand(sub => sub
        .setName("estado")
        .setDescription("Versión, tiempo prendido, memoria, servidores, reproductores y Lavalink"));
