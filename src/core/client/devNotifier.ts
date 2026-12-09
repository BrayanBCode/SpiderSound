import { APIChannel, APITextChannel, ChannelType, Client, EmbedBuilder, OverwriteType, PermissionFlagsBits, Routes } from "discord.js";
import { config } from "../config.js";
import logger from "./logger.js";
import { createCooldown } from "../../utils/tools.js";

// Avisos para el desarrollador en un canal de texto de su servidor (DEV_GUILD_ID en el .env).
// Todo va por REST: funciona desde cualquier shard aunque el servidor del dev esté en otro.

const CHANNEL_NAME = "notificaciones-bot";
const CHANNEL_TOPIC = "Avisos automáticos de Araña Sound: arranques, servidores nuevos, errores y Lavalink.";

let client: Client | undefined;
/** Canal de avisos de cada servidor del dev (guildId → id del canal), buscado o creado la primera vez */
const channelIds = new Map<string, Promise<string | undefined>>();
const allow = createCooldown(60_000);

/** Se llama al arrancar el shard; sin DEV_GUILD_ID los avisos quedan apagados */
export function initDevNotifier(c: Client) {
    client = c;
    if (!config.discord.devGuildIds.length) logger.info("[Notificaciones] Sin discord.devGuildId en config/config.yml: no se mandan avisos al servidor del dev");
}

/** Canal privado: oculto para @everyone; lo ven el dueño del bot (ownerID) y el bot. Los administradores lo ven igual (Discord) */
function privateOverwrites(c: Client, guildId: string) {
    const view = PermissionFlagsBits.ViewChannel | PermissionFlagsBits.ReadMessageHistory;
    const overwrites = [
        // El rol @everyone tiene el mismo ID que el servidor
        { id: guildId, type: OverwriteType.Role, deny: String(PermissionFlagsBits.ViewChannel) },
        { id: c.user!.id, type: OverwriteType.Member, allow: String(view | PermissionFlagsBits.SendMessages | PermissionFlagsBits.EmbedLinks) },
    ];
    const ownerId = config.discord.ownerId;
    if (ownerId) overwrites.push({ id: ownerId, type: OverwriteType.Member, allow: String(view) });
    return overwrites;
}

/** Los permisos obligatorios (bot, dueño, @everyone) pisan a los que tengan el mismo ID; los demás quedan como estaban */
export function mergeOverwrites<A extends { id: string }, B extends { id: string }>(current: A[], required: B[]): (A | B)[] {
    const ids = new Set(required.map(o => o.id));
    return [...current.filter(o => !ids.has(o.id)), ...required];
}

/** Busca el canal de avisos en el servidor del dev o lo crea (hace falta el permiso Gestionar canales). Siempre lo deja privado */
async function resolveChannel(c: Client, guildId: string): Promise<string | undefined> {
    try {
        const permission_overwrites = privateOverwrites(c, guildId);
        const channels = await c.rest.get(Routes.guildChannels(guildId)) as APIChannel[];
        const existing = channels.find(ch => ch.type === ChannelType.GuildText && ch.name === CHANNEL_NAME) as APITextChannel | undefined;
        if (existing) {
            // Asegura que siga privado sin borrar los permisos que alguien sumó a mano (ej. un socio que también ve los avisos)
            const current = existing.permission_overwrites ?? [];
            const merged = mergeOverwrites(current, permission_overwrites);
            await c.rest.patch(Routes.channel(existing.id), { body: { permission_overwrites: merged } });
            const kept = merged.length - permission_overwrites.length;
            if (kept > 0) logger.info(`[Notificaciones] #${CHANNEL_NAME}: se conservan ${kept} permiso(s) agregados a mano`);
            return existing.id;
        }

        // shortcut: si dos shards lo crean a la vez quedan dos canales; con un solo shard no pasa
        const created = await c.rest.post(Routes.guildChannels(guildId), {
            body: { name: CHANNEL_NAME, type: ChannelType.GuildText, topic: CHANNEL_TOPIC, permission_overwrites },
        }) as APIChannel;
        logger.info(`[Notificaciones] Canal #${CHANNEL_NAME} creado en el servidor del dev (${created.id})`);
        return created.id;
    } catch (err) {
        logger.warn(`[Notificaciones] No se pudo usar o crear #${CHANNEL_NAME} en ${guildId} (¿el bot tiene Gestionar canales?): ${err}`);
        channelIds.delete(guildId); // se reintenta en el próximo aviso
        return undefined;
    }
}

/**
 * Manda un aviso al canal de cada servidor del dev. Con `key`, el mismo aviso no se repite antes de un minuto
 * (para que un error en bucle no llene el canal). Nunca lanza: si falla, solo queda en el log.
 */
export async function notifyDev(embed: EmbedBuilder, key?: string): Promise<void> {
    const guildIds = config.discord.devGuildIds;
    if (!client || !guildIds.length || !client.isReady()) return;
    if (key && !allow(key)) return;

    const shard = client.shard?.ids[0];
    if (shard !== undefined) embed.setFooter({ text: `Shard ${shard}` });
    embed.setTimestamp();
    const body = { embeds: [embed.toJSON()] };

    await Promise.all(guildIds.map(async guildId => {
        const c = client!;
        if (!channelIds.has(guildId)) channelIds.set(guildId, resolveChannel(c, guildId));
        const id = await channelIds.get(guildId);
        if (!id) return;

        await c.rest.post(Routes.channelMessages(id), { body })
            .catch(err => {
                channelIds.delete(guildId); // por si borraron el canal: el próximo aviso lo busca o lo crea de nuevo
                logger.warn(`[Notificaciones] No se pudo mandar el aviso "${embed.data.title}" a ${guildId}: ${err}`);
            });
    }));
}
