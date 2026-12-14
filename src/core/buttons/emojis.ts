import { APIMessageComponentEmoji } from "discord.js";

/**
 * Emojis comunes (Unicode) de los botones del reproductor. Andan en cualquier bot: los emojis propios
 * de una app solo los puede usar esa app, y en una copia con otro token Discord rechazaba el mensaje.
 * shortcut: arreglo temporal (2026-12-13); la solución definitiva para volver a los diseños de
 * assets/emojis está pendiente de decidir (ver ROADMAP, Mantenimiento).
 */
export const PLAYER_EMOJIS = {
    queue: { name: "📜" },
    prev: { name: "⏮️" },
    playpause: { name: "⏯️" },
    next: { name: "⏭️" },
    favorite: { name: "❤️" },
    loop: { name: "🔁" },
    back10: { name: "⏪" },
    stop: { name: "⏹️" },
    fwd15: { name: "⏩" },
    shuffle: { name: "🔀" },
} satisfies Record<string, APIMessageComponentEmoji>;
