import { describe, expect, test } from "bun:test";
import { DiscordTransport, shouldSend } from "../../../src/core/client/discordLogs.js";

describe("shouldSend", () => {

    test("No incluye [Notificaciones] en el reporte", ()=> {
        const msg = "[Notificaciones] algo";
        const result = shouldSend(msg);
        expect(result).toEqual(false);
    })

    test("No incluye (Unhandled Rejection)", ()=> {
        const msg = "Unhandled Rejection - error";
        const result = shouldSend(msg);
        expect(result).toEqual(false);
    })

    test("Incluye los errores de Lavalink", ()=> {
        const msg = "[Lavalink] Nodo caído";
        const result = shouldSend(msg);
        expect(result).toEqual(true);
    })

    test("No incluye [Notificaciones] aunque este con mayusculas extras", ()=>{
        const msg = "[nOtifiCacIoNes] algo";
        const result = shouldSend(msg);
        expect(result).toEqual(false);
    })

});

describe("shouldSend: avisos que ya manda otro lado", () => {
    test("descarta Node error (nodeError ya avisa)", () => {
        expect(shouldSend("Node error: SpiderSound WebSocket connection failed")).toBe(false);
    });

    test("descarta Uncaught Exception (notifyError ya avisa)", () => {
        expect(shouldSend("Uncaught Exception - Error: algo")).toBe(false);
    });
});

describe("DiscordTransport", () => {
    // En vez de mandar a Discord, guarda lo que mandaría
    function createTransport() {
        const sent: { text: string; hasError: boolean }[] = [];
        const transport = new DiscordTransport((text, hasError) => sent.push({ text, hasError }));
        return { transport, sent };
    }

    test("junta varios logs en un solo aviso", () => {
        const { transport, sent } = createTransport();
        transport.log({ level: "warn", message: "uno" }, () => {});
        transport.log({ level: "warn", message: "dos" }, () => {});
        expect(sent.length).toBe(0); // todavía no: espera los 30 s
        transport.flush();
        expect(sent).toEqual([{ text: "[warn] uno\n[warn] dos", hasError: false }]);
    });

    test("marca el aviso si hay algún error", () => {
        const { transport, sent } = createTransport();
        transport.log({ level: "warn", message: "uno" }, () => {});
        transport.log({ level: "error", message: "dos" }, () => {});
        transport.flush();
        expect(sent[0]!.hasError).toBe(true);
    });

    test("descarta los ignorados y siempre llama al callback", () => {
        const { transport, sent } = createTransport();
        let calls = 0;
        transport.log({ level: "warn", message: "[Notificaciones] falló" }, () => calls++);
        transport.flush();
        expect(calls).toBe(1);
        expect(sent.length).toBe(0);
    });

    test("después de mandar, la lista queda vacía", () => {
        const { transport, sent } = createTransport();
        transport.log({ level: "warn", message: "uno" }, () => {});
        transport.flush();
        transport.flush();
        expect(sent.length).toBe(1);
    });
});
