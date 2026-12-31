import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { PlayerEmojis } from "../../../src/core/buttons/emojis.js";

/** App de Discord falsa: `existing` son los emojis ya subidos y `failing` los que no deja subir */
function fakeApp(existing: string[], failing: string[] = []) {
    const uploaded: { name: string, attachment: string }[] = [];
    return {
        uploaded,
        fetch: async () => new Map(existing.map(name => [`id-${name}`, { id: `id-${name}`, name }])),
        create: async (options: { name: string, attachment: string }) => {
            if (failing.includes(options.name)) throw new Error("no se pudo");
            uploaded.push(options);
            return { id: `nuevo-${options.name}`, name: options.name };
        },
    };
}

const load = async (app: object) => {
    const emojis = new PlayerEmojis();
    await emojis.load(app as Parameters<PlayerEmojis["load"]>[0]);
    return emojis;
};

describe("PlayerEmojis", () => {
    test("sin cargar usa los emojis comunes", () => {
        expect(new PlayerEmojis().get("queue")).toEqual({ name: "📜" });
    });

    test("reusa los que ya están en la app y sube solo los que faltan", async () => {
        const app = fakeApp(["queue", "stop", "otro_de_la_app"]);
        const emojis = await load(app);

        expect(app.uploaded.map(e => e.name).sort()).toEqual(["back10", "favorite", "fwd15", "loop", "next", "playpause", "prev", "shuffle"]);
        expect(emojis.get("queue")).toEqual({ id: "id-queue", name: "queue" });
        expect(emojis.get("next")).toEqual({ id: "nuevo-next", name: "next" });
    });

    test("cada emoji tiene su imagen en assets/emojis", async () => {
        const app = fakeApp([]);
        await load(app);
        expect(app.uploaded).toHaveLength(10);
        expect(app.uploaded.filter(e => !existsSync(e.attachment))).toEqual([]);
    });

    test("si uno no se puede subir, solo ese usa el común", async () => {
        const emojis = await load(fakeApp([], ["loop"]));
        expect(emojis.get("loop")).toEqual({ name: "🔁" });
        expect(emojis.get("prev")).toEqual({ id: "nuevo-prev", name: "prev" });
    });

    test("si Discord no responde, usa los comunes sin fallar", async () => {
        const emojis = await load({ ...fakeApp([]), fetch: async () => { throw new Error("sin conexión"); } });
        expect(emojis.get("stop")).toEqual({ name: "⏹️" });
    });
});
