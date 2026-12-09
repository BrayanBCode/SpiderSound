import { EmbedBuilder } from "discord.js";
import TransportStream from "winston-transport";
import { notifyDev } from "./devNotifier.js";
import { packLines } from "../../utils/tools.js";

// Manda los logs de warn y error a #notificaciones-bot, juntando los de 30 s en un solo aviso
// (uno por mensaje llenaría el canal y chocaría con los límites de Discord).

/** En minúscula: se comparan contra el mensaje ya pasado a minúscula */
const IGNORED_PREFIXES = [
    "[notificaciones]",     // si mandar el aviso falla y eso se reenviara, quedaría en bucle
    "uncaught exception",   // estos dos ya los avisa notifyError
    "unhandled rejection",
    "node error:",          // nodeError ya manda su propio aviso de Lavalink
];

const FLUSH_DELAY = 30_000;
/** Lo que entra en la descripción de un embed (4096) dejando lugar para el bloque de código */
const MAX_DESCRIPTION = 4000;

export function shouldSend(message: string): boolean {
    message = message.toLowerCase();
    const found = IGNORED_PREFIXES.some((msg) => message.startsWith(msg));

    if (found) return false;
    return true;
}

/** Arma un embed por cada tanda de líneas y lo manda al canal del dev */
function sendToDiscord(text: string, hasError: boolean) {
    return notifyDev(new EmbedBuilder()
        .setTitle(hasError ? "🔴 Errores en los logs" : "🟡 Advertencias en los logs")
        .setColor(hasError ? "Red" : "Orange")
        .setDescription(`\`\`\`\n${text}\n\`\`\``));
}

export class DiscordTransport extends TransportStream {
    private pending: string[] = [];
    private hasError = false;
    private timer: ReturnType<typeof setTimeout> | undefined;

    /** `send` se puede cambiar en los tests para no mandar nada a Discord */
    constructor(private readonly send: (text: string, hasError: boolean) => unknown = sendToDiscord) {
        super({ level: "warn" });
    }

    log(info: { level: string; message: string }, callback: () => void) {
        if (shouldSend(info.message)) {
            this.pending.push(`[${info.level}] ${info.message}`);
            if (info.level === "error") this.hasError = true;
            // Una flecha y no this.flush suelto: si no, dentro de flush `this` ya no sería este objeto
            this.timer ??= setTimeout(() => this.flush(), FLUSH_DELAY);
        }
        callback();
    }

    /** Manda lo pendiente y vacía la lista. Público para poder probarlo sin esperar los 30 s */
    flush() {
        clearTimeout(this.timer);
        this.timer = undefined;
        if (!this.pending.length) return;

        const chunks = packLines(this.pending, MAX_DESCRIPTION);
        const hasError = this.hasError;
        this.pending = [];
        this.hasError = false;

        for (const chunk of chunks) this.send(chunk, hasError);
    }
}
