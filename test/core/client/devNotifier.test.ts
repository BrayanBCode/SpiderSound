import { describe, expect, test } from "bun:test";
import { mergeOverwrites } from "../../../src/core/client/devNotifier.js";

describe("mergeOverwrites", () => {
    const required = [
        { id: "guild", deny: "1024" },
        { id: "bot", allow: "84992" },
        { id: "owner", allow: "66560" },
    ];

    test("conserva los permisos agregados a mano (ej. un socio)", () => {
        const current = [{ id: "socio", allow: "66560" }, { id: "rolMods", allow: "1024" }];
        const merged = mergeOverwrites(current, required);
        expect(merged).toHaveLength(5);
        expect(merged).toContainEqual({ id: "socio", allow: "66560" });
        expect(merged).toContainEqual({ id: "rolMods", allow: "1024" });
    });

    test("los obligatorios pisan a los que tienen el mismo ID (el canal sigue privado)", () => {
        const current = [{ id: "guild", allow: "1024" }, { id: "socio", allow: "66560" }];
        const merged = mergeOverwrites(current, required);
        expect(merged.filter(o => o.id === "guild")).toEqual([{ id: "guild", deny: "1024" }]);
        expect(merged).toHaveLength(4);
    });

    test("canal sin permisos previos: quedan solo los obligatorios", () => {
        expect(mergeOverwrites([], required)).toEqual(required);
    });
});
