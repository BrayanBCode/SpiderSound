import { formatMS_HHMMSS } from "../../utils/tools.js";

// Funciones de /dev (comando solo para el dueño del bot, en su servidor). Sin Discord: se prueban solas.

/** Variables del .env que nunca pueden salir en un mensaje */
const SECRET_KEYS = ["token", "lavalinkPassword", "YT_CIPHER_TOKEN", "DATABASE_URL"];

/** Las últimas `count` líneas de un texto (sin la línea vacía del final) */
export function tailLines(text: string, count: number): string[] {
    const lines = text.split(/\r?\n/);
    if (lines.at(-1) === "") lines.pop();
    return lines.slice(-count);
}

/** Tapa cada secreto que aparezca en el texto. Se ignoran los cortos: taparían pedazos de palabras comunes */
export function redactSecrets(text: string, secrets: (string | undefined)[]): string {
    for (const secret of secrets) {
        if (secret && secret.length >= 6) text = text.replaceAll(secret, "[oculto]");
    }
    return text;
}

/** Los valores de los secretos del .env de este proceso */
export const envSecrets = (env = process.env) => SECRET_KEYS.map(key => env[key]);

/** "3 d 4 h 12 min" a partir de segundos */
export function formatUptime(seconds: number): string {
    const d = Math.floor(seconds / 86400);
    const h = Math.floor(seconds % 86400 / 3600);
    const m = Math.floor(seconds % 3600 / 60);
    return [d && `${d} d`, (d || h) && `${h} h`, `${m} min`].filter(Boolean).join(" ");
}

export const formatMB = (bytes: number) => `${Math.round(bytes / 1024 / 1024)} MB`;

/** Lo que /dev estado muestra de cada servidor con reproductor */
export interface ListeningInfo {
    guild: string;
    /** Con el temporizador de inactividad corriendo: se va en menos de un minuto */
    leaving: boolean;
    paused: boolean;
    playing: boolean;
    /** Personas (no bots) en el canal de voz */
    listeners: number;
    queue: number;
    volume: number;
    loop: string;
    track?: { title: string; author: string; position: number; duration: number; isStream: boolean };
}

const STATUS = {
    leaving: "⏳ por desconectar",
    paused: "⏸️ pausado",
    playing: "▶️ reproduciendo",
    idle: "⏹️ sin música",
};

/** Dos líneas por servidor: estado, gente, cola, loop y volumen; abajo la canción y por dónde va */
export function listeningLine(info: ListeningInfo): string {
    const status = info.leaving ? STATUS.leaving : info.paused ? STATUS.paused : info.playing ? STATUS.playing : STATUS.idle;
    const extras = [
        `👥 ${info.listeners}`,
        `cola ${info.queue}`,
        info.loop !== "off" && `🔁 ${info.loop}`,
        `🔊 ${info.volume}%`,
    ].filter(Boolean).join(" · ");
    const head = `**${info.guild}** · ${status} · ${extras}`;
    if (!info.track) return head;

    const { title, author, position, duration, isStream } = info.track;
    const time = isStream ? "en vivo" : `${formatMS_HHMMSS(position)} / ${formatMS_HHMMSS(duration)}`;
    return `${head}\n└ ${title} — ${author} (${time})`;
}

/** Junta bloques separados por una línea en blanco hasta `max` caracteres; `hidden` es cuántos no entraron */
export function fitLines(lines: string[], max: number): { text: string; hidden: number } {
    let text = "";
    for (const [i, line] of lines.entries()) {
        const next = text ? `${text}\n\n${line}` : line;
        if (next.length > max) return { text, hidden: lines.length - i };
        text = next;
    }
    return { text, hidden: 0 };
}
