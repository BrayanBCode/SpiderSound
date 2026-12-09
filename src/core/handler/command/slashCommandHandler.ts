import { REST, Routes } from "discord.js";
import { config } from "../../config.js";
import { readdirSync } from "fs";
import { join } from "path";
import { BClient } from "../../client/BClient.js";
import { SlashCommand } from "../../classes/SlashCommand.js";
import logger from "../../client/logger.js";


export async function registerSlashCommands(client: BClient) {
    const stringPath = join(import.meta.dir, "../../../commands/slash")
    const commandsFolders = readdirSync(stringPath, { withFileTypes: true }).filter((entry) => entry.isDirectory());

    const commandsStringPath = commandsFolders.map((folder) => {
        const files = readdirSync(join(stringPath, folder.name)).filter(file => file.endsWith(".ts"))

        return files.map((file) => {
            return join(stringPath, folder.name, file)
        })

    }).flat()

    try {
        for (const filePath of commandsStringPath) {
            const SlashCmd = await import(filePath).then((mod) => mod.default) as SlashCommand;

            try {
                SlashCmd.toJSON()

                client.slashCommands.set(SlashCmd.name, SlashCmd)

                // logger.debug(`[RegisterSlashCommands] || Comando ${SlashCmd.name} verificado. ||`);
            } catch (err) {
                logger.error(`[RegisterSlashCommands] Error en el comando ${SlashCmd.name}: ${err}`)
            }

        }
    }
    catch (error) {
        logger.error(`[RegisterSlashCommands] Error al registrar los comandos: ${error}`);
    }
    const rest = new REST().setToken(process.env.token as string);

    // Los de la categoría Dev (/dev) nunca van globales: solo al servidor del dev, si hay uno configurado
    const all = Array.from(client.slashCommands.values());
    const commandsArray = all.filter(cmd => cmd.getCategory !== "Dev").map(cmd => cmd.toJSON());
    const devCommands = all.filter(cmd => cmd.getCategory === "Dev").map(cmd => cmd.toJSON());

    await rest.put(
        Routes.applicationCommands(config.discord.clientId),
        { body: commandsArray }
    );
    logger.info(`[SlashCommands] ${commandsArray.length} comandos registrados en Discord: ${commandsArray.map(c => c.name).join(", ")}`);

    const devGuildIds = config.discord.devGuildIds;
    if (!devGuildIds.length) return logger.info("[SlashCommands] Sin discord.devGuildId: /dev no se registra");
    for (const devGuildId of devGuildIds) {
        try {
            await rest.put(Routes.applicationGuildCommands(config.discord.clientId, devGuildId), { body: devCommands });
            logger.info(`[SlashCommands] ${devCommands.length} comandos del dev registrados en ${devGuildId}: ${devCommands.map(c => c.name).join(", ")}`);
        } catch (err) {
            logger.warn(`[SlashCommands] No se pudieron registrar los comandos del dev en ${devGuildId} (¿el bot está en ese servidor?): ${err}`);
        }
    }

}