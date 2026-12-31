import type { APIMessageComponentEmoji, ApplicationEmojiManager } from "discord.js";
import { join } from "node:path";
import logger from "../client/logger.js";

const EMOJIS_DIR = join(import.meta.dir, "../../../assets/emojis");

/** Emojis comunes: respaldo de cada botón si el diseño propio no está disponible. La clave es el nombre del PNG */
const FALLBACK = {
    queue: "📜",
    prev: "⏮️",
    playpause: "⏯️",
    next: "⏭️",
    favorite: "❤️",
    loop: "🔁",
    back10: "⏪",
    stop: "⏹️",
    fwd15: "⏩",
    shuffle: "🔀",
};

export type PlayerEmojiName = keyof typeof FALLBACK;
const NAMES = Object.keys(FALLBACK) as PlayerEmojiName[];

/**
 * Emojis de los botones del reproductor. Un emoji propio solo lo puede usar la app donde se subió, así que
 * los IDs no van en el código: al arrancar se buscan por nombre en la app del bot y se suben los que falten.
 */
export class PlayerEmojis {
    private readonly ids = new Map<PlayerEmojiName, string>();

    get(name: PlayerEmojiName): APIMessageComponentEmoji {
        const id = this.ids.get(name);
        return id ? { id, name } : { name: FALLBACK[name] };
    }

    /**
     * Nunca lanza: sin los diseños, el reproductor anda igual con los emojis comunes.
     * shortcut: con varios shards, en el primer arranque todos intentan subirlos y los que pierden usan los
     * comunes hasta reiniciar; al llegar a ~2500 servidores, subirlos una vez desde shards.ts.
     */
    async load(app: Pick<ApplicationEmojiManager, "fetch" | "create">): Promise<void> {
        try {
            for (const emoji of (await app.fetch()).values()) {
                const name = NAMES.find(n => n === emoji.name);
                if (name) this.ids.set(name, emoji.id);
            }
        } catch (err) {
            logger.warn(`[Emojis] No se pudieron leer los de la app, se usan los comunes: ${(err as Error).message}`);
            return;
        }

        const missing = NAMES.filter(name => !this.ids.has(name));
        await Promise.all(missing.map(async name => {
            try {
                const { id } = await app.create({ name, attachment: join(EMOJIS_DIR, `${name}.png`) });
                this.ids.set(name, id);
                logger.info(`[Emojis] "${name}" subido a la app del bot`);
            } catch (err) {
                logger.warn(`[Emojis] No se pudo subir "${name}", ese botón usa ${FALLBACK[name]}: ${(err as Error).message}`);
            }
        }));
        logger.info(`[Emojis] ${this.ids.size} de ${NAMES.length} botones con el diseño propio`);
    }
}
