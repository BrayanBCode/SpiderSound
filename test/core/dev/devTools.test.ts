import { describe, expect, test } from "bun:test";
import { envSecrets, fitLines, formatUptime, listeningLine, redactSecrets, tailLines } from "../../../src/core/dev/devTools.js";

describe("tailLines", () => {
    test("devuelve las últimas líneas sin la vacía del final", () => {
        expect(tailLines("a\nb\nc\n", 2)).toEqual(["b", "c"]);
    });

    test("con menos líneas que las pedidas devuelve todas", () => {
        expect(tailLines("a\r\nb", 10)).toEqual(["a", "b"]);
    });
});

describe("redactSecrets", () => {
    test("tapa cada aparición de un secreto", () => {
        expect(redactSecrets("token abcdef123 y otra vez abcdef123", ["abcdef123"])).toBe("token [oculto] y otra vez [oculto]");
    });

    test("ignora secretos vacíos o muy cortos", () => {
        expect(redactSecrets("un error", [undefined, "", "un"])).toBe("un error");
    });

    test("envSecrets lee las variables del .env", () => {
        expect(envSecrets({ token: "t0ken-secreto", DATABASE_URL: "postgres://x" })).toContain("t0ken-secreto");
    });
});

describe("formatUptime", () => {
    test("muestra días, horas y minutos", () => {
        expect(formatUptime(3 * 86400 + 4 * 3600 + 12 * 60)).toBe("3 d 4 h 12 min");
    });

    test("sin días ni horas, solo minutos", () => {
        expect(formatUptime(125)).toBe("2 min");
    });

    test("con días y 0 horas, muestra las 0 h", () => {
        expect(formatUptime(86400 + 60)).toBe("1 d 0 h 1 min");
    });
});

describe("listeningLine", () => {
    const base = { guild: "Mi server", leaving: false, paused: false, playing: true, listeners: 3, queue: 5, volume: 80, loop: "off" };

    test("reproduciendo con canción: dos líneas", () => {
        const track = { title: "Canción", author: "Artista", position: 83_000, duration: 225_000, isStream: false };
        const [head, song] = listeningLine({ ...base, track }).split("\n");
        expect(head).toBe("**Mi server** · ▶️ reproduciendo · 👥 3 · cola 5 · 🔊 80%");
        expect(song).toStartWith("└ Canción — Artista (");
    });

    test("por desconectar le gana a pausado", () => {
        expect(listeningLine({ ...base, leaving: true, paused: true })).toContain("⏳ por desconectar");
    });

    test("muestra el loop solo si está activo, y los streams como en vivo", () => {
        const track = { title: "Radio", author: "X", position: 0, duration: 0, isStream: true };
        const text = listeningLine({ ...base, loop: "queue", track });
        expect(text).toContain("🔁 queue");
        expect(text).toContain("(en vivo)");
    });
});

describe("fitLines", () => {
    test("si entran todos, no oculta ninguno", () => {
        expect(fitLines(["a", "b"], 100)).toEqual({ text: "a\n\nb", hidden: 0 });
    });

    test("corta antes de pasarse y cuenta los que quedaron afuera", () => {
        const lines = Array.from({ length: 500 }, (_, i) => `servidor ${i} `.padEnd(100, "x"));
        const { text, hidden } = fitLines(lines, 3900);
        expect(text.length).toBeLessThanOrEqual(3900);
        expect(text.split("\n\n").length + hidden).toBe(500);
    });
});
