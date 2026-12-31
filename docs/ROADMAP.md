# Roadmap — Araña Sound

> Plan de trabajo acordado. Ir **en este orden**, una rama y un PR por etapa (`categoria/implementacion`).
> Ramas: cada cambio sale de `Development` en una rama `categoria/implementacion` y vuelve por PR a `Development`. Antes de abrir el PR se trae lo último de `Development` a la rama (`git merge origin/Development`) y los conflictos se resuelven en la rama, así el merge a `Development` queda limpio. Cada release es un PR de `Development` a `main` (desde 2026-11-17).
> Antes de sumar algo que no esté acá, anotarlo en [Ideas sueltas](#ideas-sueltas-no-planificadas) en vez de empezarlo.

Última actualización: 2026-12-08

---

## Estado actual

- **Bot público en producción 24/7** desde el 2026-11-29, en el hosting de [Absolute Corp](https://itsabsolutecorp.com), que nos patrocina, con SQLite (`data/bot.db`, sin `DATABASE_URL`). Está verificado y en 6 servidores. Desde la PC de desarrollo no hay acceso a ese servidor ni a sus logs: ante un error en producción, pedirle los logs al socio.
- Por eso las prioridades se reordenaron (2026-11-29): primero lo que se puede hacer y probar desde acá, que es el código que cualquiera hospeda (autohosting, calidad, migración), y lo que depende del servidor de producción queda atado al autodeploy.
- Stack en Docker: **Bun** + **Lavalink 4.2** + plugin de YouTube (versión elegida al arrancar: release o snapshot) + **yt-cipher** + **spotify-tokener** + **moonlink.js 5.2** (con parche).
- YouTube ✅ · Spotify ✅: canciones, álbumes, playlists públicas y artistas (top 10), con la API del reproductor web y el token anónimo de **spotify-tokener**. Las playlists privadas o armadas para una cuenta (Daily Mix) no cargan; de cada playlist se cargan las primeras **100**.
- Última release: [v3.8.1](https://github.com/BrayanBCode/SpiderSound/releases/tag/v3.8.1) (2026-12-14): los botones del reproductor vuelven a aparecer en cualquier bot (emojis comunes, arreglo temporal). Antes: v3.8.0 (2026-12-09): varios servidores del dev (`devGuildId` en lista) y `devIds` para que socios y colaboradores usen `/dev`. Antes: v3.7.0 (2026-12-08): los logs de warn y error llegan a `#notificaciones-bot` y el comando `/dev` (`logs` y `estado`, solo en el servidor del dev). Antes: v3.6.2 (2026-12-08): `#notificaciones-bot` conserva los permisos agregados a mano, tope a los logs de Docker y log `[Config]` más claro. Antes: v3.6.1 (2026-12-07): Absolute Corp como patrocinador en los README y los links a la web en su dominio nuevo (`spidersound.itsabsolutecorp.com`). Antes: v3.6.0 (2026-11-26): bot en inglés y español según el servidor (`/language`), textos en `src/i18n/` y configuración no secreta en `config/config.yml`. Las anteriores están en [Releases](https://github.com/BrayanBCode/SpiderSound/releases).
- Repo: SpiderSound (público, Apache 2.0 con `NOTICE`). README en español y en inglés (`README.en.md`).
- Web: https://spidersound.itsabsolutecorp.com/ (repo `spider-bot-page`, con su propio roadmap). Rediseñada el 2026-11-29 para promocionar las dos formas de usarlo: el bot público 24/7 y el autohosting. Desde el 2026-12-03 está en el dominio de Absolute Corp.
- Supabase (base compartida de cuando el bot iba por turnos en dos PCs) quedó como copia con los datos hasta el 2026-11-29; ya no la usa producción.

### Cómo llega un cambio a producción

Hoy: se publica una release (PR de `Development` a `main` y release en GitHub) y el socio corre `update.sh` en el servidor. Con el autodeploy (etapa 3) eso pasa a ser automático.

Para probar en local, usar un **bot de pruebas** con su propio token. Prender el bot acá con el token del público crea una segunda copia (respuestas duplicadas, voz que se pisa).

---

## 1. Autohosting de primera

**Objetivo:** que alguien sin experiencia pueda levantar su propio Araña Sound. Es lo que sí controlamos, y lo que promociona la web.

- [x] **Ver los logs de producción desde Discord** (planeado y hecho 2026-12-08, va antes que el instalador): desde esta PC no hay acceso al servidor de Absolute Corp, y hoy cada error obliga a pedirle los logs al socio. Dos PRs:
  - ✅ **A. Avisos de `warn` y `error` a `#notificaciones-bot`** (hecho 2026-12-08, `src/core/client/discordLogs.ts`; también ignora `Node error:`, que ya avisa `nodeError`): un transporte de winston (nivel `warn`) que manda por `notifyDev`. Junta los avisos de ~30 s en un solo embed (hay ~56 `logger.warn/error`: uno por mensaje llenaría el canal y pegaría en los límites de Discord). Ignora los `[Notificaciones]` (si no, un aviso que falla se reenvía en bucle) y no repite lo que ya avisa `notifyError` (excepciones y promesas sin manejar).
  - ✅ **B. Comando `/dev`** (hecho 2026-12-08, `src/commands/slash/dev/dev.ts` y `src/core/dev/devTools.ts`; `estado` también lista cada servidor con reproductor: estado, gente, cola, loop, volumen y canción, y si no entran en el embed van completos en `escuchando.txt`) con `logs [cantidad] [nivel]` (últimas líneas de `combined.log` o `error.log`; si es largo, como archivo adjunto) y `estado` (versión, tiempo prendido, memoria, servidores, reproductores y Lavalink). Slash registrado **solo en el servidor de `devGuildId`**, oculto salvo para administradores y además filtrado por `ownerId`. Respuesta **visible en el canal** (decidido 2026-12-08), así que usarlo en `#notificaciones-bot`, que es privado. Antes de mandar se tapan el token y las contraseñas.
  - Descartado: comandos con prefijo. En un servidor necesitan el intent privilegiado Message Content, que en un bot verificado Discord tiene que aprobar. Fuera de alcance: los logs de Lavalink (el bot necesitaría el socket de Docker, que es root en el servidor).
- [ ] **Instalador** que haga el proceso por la persona (pedido 2026-11-29). Hoy la guía da miedo: hay que editar archivos de configuración y buscar en los logs de Lavalink el código para iniciar sesión con Google y después el refresh token de YouTube. El instalador debería:
  - pedir los datos (token del bot, ID de la aplicación, dueño) y armar `.env`, `config/config.yml` y `application.yml` a partir de los ejemplos, generando las contraseñas internas solo;
  - levantar Lavalink, leer sus logs y mostrar el enlace y el código de Google; cuando la persona inicia sesión, guardar el refresh token en `application.yml` y reiniciar Lavalink;
  - revisar antes que Docker esté instalado y andando, y al final esperar el aviso `Online` del bot (como `update.sh`).
  - Decidir antes de empezar: un script `install.sh` + `install.bat` (como `update`), o un solo script en Bun dentro de un contenedor (un solo código para Windows, Linux y macOS, sin pedir que instalen Bun).
- [ ] Logs y avisos a `#notificaciones-bot` en inglés: los lee quien hospeda su propia copia del bot, que puede no hablar español. Idioma elegido en la configuración (no por servidor: es uno solo para toda la instancia), español por defecto. Los mensajes de los logs pasan a un archivo de textos como `src/i18n/`; el prefijo `[Contexto]` queda igual en los dos idiomas para poder buscarlo (pedido 2026-11-26).
- [ ] Revisar la guía de autohosting de la web contra el estado real de `update.sh` y `config.yml`, y simplificarla cuando exista el instalador.

---

## 2. Calidad y CI

**Objetivo:** que una release mala no llegue a producción, más todavía con el autodeploy (etapa 3).

- [ ] Fase 2 del CI: tests del parche de moonlink y de regresión.
- [ ] Dependabot para las GitHub Actions.
- [ ] **Refactors a POO** (revisado 2026-12-08): el proyecto se pensó en POO, pero quedó estado suelto en algunos archivos, fuera de una clase. Los programa el dueño, para aprender. Uno por rama (`refactor/...` desde `Development`), después de la parte A de los logs. En orden:
  1. **`InactivityManager`** (`src/core/events/Bot/voiceStateUpdate.ts`): hoy es un `Map` suelto con `startInactivityTimer` y `clearInactivityTimer` exportadas fuera de la clase. Pasa a ser una clase con el `Map` privado y métodos `start()` y `clear()`, con una instancia en `BClient` (`client.inactivity`).
  2. **`DevNotifier`** (`src/core/client/devNotifier.ts`): hoy `let client` y `let channelId` sueltos, y `initDevNotifier` solo para llenarlos. Pasa a ser una clase que recibe el cliente en el constructor, con una instancia en `BClient` (`client.notifier.send(...)`).
  3. **`failedNodes`** (`src/core/events/Music/NodeReady.ts`): el `Set` y `markNodeError` sueltos, y otro evento (`nodeError`) entra a ese estado. Que lo guarde `BClient` o un campo estático.
  4. **`startingPlayback`** (`src/core/strategy/PlaybackStrategy.ts`): el `Set` está fuera de la clase que lo usa; pasa a `private static` dentro de `PlaybackStrategy`.
  5. Opcionales: la caché de idiomas (`src/i18n/index.ts`) en una clase chica, y `uncaughtException`/`unhandledRejection` (`src/core/events/error/`) como clases, igual que los demás eventos, en vez de objetos `{ name, execute }`.
  - No se tocan las funciones sin estado (`timing.ts`, `utils/`, `errorText`, `databaseUrl`) ni las de `music/player.ts`, que reciben el `Player` de moonlink: esa clase es de la librería y no se le pueden agregar métodos.

---

## 3. Autodeploy

**Objetivo:** que el servidor del socio se actualice solo al publicar una release, sin que él tenga que intervenir (pedido 2026-11-29).

- [ ] Elegir cómo: una tarea programada en el servidor que revise si hay una release nueva y corra `update.sh`, o un runner de GitHub Actions en el servidor que lo corra al publicar la release. Cualquiera de las dos necesita que el socio lo instale una vez.
- [ ] Que siga solo releases (`main`), nunca `Development`.
- [ ] Avisar el resultado en `#notificaciones-bot` (actualizado a tal versión, o falló y sigue la anterior). Si el bot no vuelve, volver a la versión anterior solo.
- [ ] Documentarlo para quien hospeda su copia (opcional para ellos).

---

## 4. Migrar de moonlink a `lavalink-client` (v4.0.0)

moonlink.js dejó de recibir soporte (la última versión, 5.2.0, es de febrero de 2026). No urge: el audio y la voz los maneja Lavalink, y moonlink solo reenvía los eventos de voz de Discord y habla con la API v4 de Lavalink, que es estable (el compose usa `lavalink:4`, así que una v5 no llega sola). Subió de "más adelante" a etapa porque se puede probar entera en local con el bot de pruebas (2026-11-29). Adelantarla si Lavalink anuncia v5 o deja de arreglar v4, si Discord cambia cómo se conectan los bots a voz, o si hace falta otro parche más para moonlink.

- [ ] Antes de empezar, revisar el changelog de `lavalink-client` y comparar sus funciones con lo que usamos de moonlink (22 archivos en `src/`). Reemplazo elegido: `lavalink-client` (activo, TypeScript, Lavalink v4 con plugins; trae cola, autoplay y reanudar sesión). `shoukaku` quedó descartado: es más bajo nivel y tampoco se actualiza desde febrero.
- [ ] Primero conexión, `/play`, cola y eventos.
- [ ] Después `/loop`, `/shuffle`, volumen, reanudar y el mensaje del reproductor.
- [ ] Al final, borrar el parche de moonlink y [`docs/PARCHES.md`](PARCHES.md). Sale como v4.0.0.

---

## 5. Funciones más allá de la música

- [ ] Roles por reacción (reaction roles). El link de invitación ya pide Gestionar roles y Añadir reacciones; falta sumar el intent `GuildMessageReactions` y los partials de mensaje y reacción.
- [ ] Otros comandos generales (definir lista antes de empezar).

---

## 6. Escalar (cuando el bot llegue a ~100 servidores)

**No empezar antes de tiempo** (decidido 2026-11-29, con el bot en 6 servidores). Al llegar, repasar en detalle:

- Bloqueos de YouTube: hoy hay una IP y una cuenta OAuth. Opciones: rotación de IPv6, varias cuentas, varios nodos de Lavalink.
- Capacidad del servidor (ver los límites de recursos en Mantenimiento).
- Sharding (Discord lo exige desde ~2500 servidores).
- Plan B de fuentes si YouTube bloquea.
- Donaciones: solo voluntarias y sin beneficios a cambio.

---

## 7. Dashboard web (lo último)

**Objetivo:** controlar el reproductor y gestionar favoritos/playlists desde el navegador **sin exponer el servidor**. Queda para el final (2026-11-29): para el bot público necesita exponer un servidor que no manejamos, y en el autohosting suma mucha complejidad.

**Arquitectura:**
- Dashboard como **contenedor Docker** propio; habla con el bot por la red interna de Docker.
- Acceso desde afuera:
  - Solo para mí / pocos amigos → **Tailscale** (nunca público, gratis, sin dominio).
  - Para miembros del servidor → **Cloudflare Tunnel** (`cloudflared` como contenedor, sin abrir puertos del router). URL fija requiere dominio propio (~USD 10/año); el túnel rápido `trycloudflare.com` cambia de URL cada vez.
- **Login con Discord (OAuth2)**: sin sesión no se hace nada.

**Reglas de seguridad (obligatorias):**
- [ ] Controlar la reproducción solo si el usuario está en el canal de voz del bot (misma regla que `requireListener`).
- [ ] Cada usuario ve y edita solo sus favoritos/playlists.
- [ ] Validar toda entrada, rate limiting por usuario/IP.
- [ ] Cookies de sesión `HttpOnly` + `Secure`, protección CSRF.
- [ ] Ningún puerto del dashboard publicado al host; solo lo ve el túnel.

---

## Mantenimiento

- Si YouTube deja de sonar: revisar `docker compose logs lavalink` (motivo por cliente). Si aparece `oauth2 token fetch: 400`, regenerar el refresh token. El log arranca con `[YouTubePlugin]` y la versión del plugin en uso; si la última del canal falla, probar el otro canal (`YOUTUBE_PLUGIN_CHANNEL` en `.env`) o dejarlo vacío para usar la versión fija de `application.yml`, y recrear Lavalink (`docker compose up -d lavalink`).
- **Plugin de YouTube fijado en `aec0f81`** (2026-12-31): los snapshots desde `edb5699` y la 2.0.0-rc.1 traen SABR, y con eso muchas canciones vuelven a 0:00 al minuto y después se cortan ([youtube-source#265](https://github.com/lavalink-devs/youtube-source/issues/265)). Los ejemplos vienen con el canal vacío y esa versión fija en `application.example.yml`; producción quedó igual. Cuando se cierre el issue, probar una canción entera y volver a `dev`.
- **Emojis de botones** (2026-12-13): son emojis comunes (Unicode) en `src/core/buttons/emojis.ts`. Antes eran emojis propios de la app pública, y en una copia con otro token Discord rechazaba el mensaje del reproductor entero (`COMPONENT_INVALID_EMOJI`): sonaba la música pero no aparecían los botones. **Arreglo temporal:** falta decidir la solución definitiva para volver a los diseños propios (`assets/emojis/`). Opción charlada: que el bot suba los que le falten a su propia app al arrancar y use esos IDs, con los Unicode como respaldo si falla.
- Calidad de audio (opcional): `resamplingQuality: LOW → HIGH` en `application.yml`; lo que más pesa es el bitrate del canal de voz.
- Si álbumes, playlists o artistas de Spotify dejan de cargar: revisar `docker compose logs spotify-tokener` y buscar `Partner API failed` en los logs de Lavalink. Puede que Spotify haya cambiado algo y haga falta actualizar la imagen (`docker compose pull spotify-tokener`) o LavaSrc.
- **Límites de recursos** en `docker-compose.yml` (medidos el 2026-11-17 con una canción sonando): bot 256 MB / 0,5 núcleo, Lavalink 1 GB / 1,5 núcleos con heap de 512 MB (`-Xmx512m`; antes la JVM se reservaba ~4 GB), yt-cipher 384 MB / 1, spotify-tokener 512 MB / 1. Cada uno por encima del pico medido. Si un contenedor se reinicia solo, revisar `docker inspect -f '{{.State.OOMKilled}}'` y subirle el límite; con varios servidores escuchando a la vez, Lavalink va a necesitar más.
- **Parche de moonlink.js** (`patches/moonlink.js@5.2.0.patch`, `bun patch`, 2026-11-18 y 2026-11-21): tres bugs de moonlink 5.2.0 con Lavalink 4.2. Faltaba `channelId` al recuperar un reproductor (400 y corte de ~20 s). Se reiniciaba el reproductor con la voz ya reconectada (corte y a veces salto de canción). Y `play()` no mandaba el volumen (un reproductor nuevo sonaba al 100 %). Qué arregla cada uno, el estado en moonlink y qué revisar al actualizar: [`docs/PARCHES.md`](PARCHES.md).
- **Avisos en Discord** (GitHub Actions, 2026-11-19): al publicar un release (`release-discord.yml`) se manda un embed con las notas, la versión anterior y la comparación de cambios; en cada push (`push-discord.yml`), los commits agrupados por tipo (✨ feat, 🐛 fix, 🧹 el resto) con enlace, sin los merges, el PR si vino de uno y un color por rama (main verde, Development azul, otras gris). Cada uno va a su canal: secrets `DISCORD_RELEASE_WEBHOOK` y `DISCORD_COMMITS_WEBHOOK`. Los dos usan el nombre del bot y la variable opcional `DISCORD_BOT_AVATAR_URL`; los mensajes se arman en `.github/release-discord.jq` y `.github/push-discord.jq`. En el webhook de GitHub del canal están destildados "Releases" y "Pushes" para que no lleguen dos veces.
- **Actualizar en el servidor** (`update.sh` / `update.bat`, 2026-11-20): `git pull --ff-only`, `docker compose pull --ignore-buildable`, `docker compose up -d --build --remove-orphans` y `docker image prune -f`. Frena si hay cambios locales en archivos del repo, o si falta `.env` o `application.yml` o son carpetas (2026-11-26: Docker Desktop crea una carpeta vacía en el lugar de un archivo montado que no existe, aun con `create_host_path: false`, así que el compose no lo puede evitar), y avisa si cambiaron `.env.example` o `application.example.yml`. Al final espera hasta 90 s el aviso `Online` del bot y falla si no llega o el contenedor se reinicia. Necesita Docker Compose con `--ignore-buildable` (v2.15 o más nuevo).
- **Healthcheck de Lavalink** (`docker-compose.yml`, 2026-11-21): `curl` a `/version` (sin contraseña responde 401, alcanza para saber que está arriba), con 120 s de gracia al arrancar porque baja el plugin de YouTube. El bot tiene `depends_on: lavalink: condition: service_healthy`: antes arrancaba apenas se creaba el contenedor de Lavalink y los primeros intentos de conexión fallaban.
- **Si Lavalink se reinicia en bucle con `Failed to delete ./plugins/youtube-plugin-….jar`** (2026-12-08, en producción): la carpeta `plugins/` no es del usuario de Lavalink (322), que no puede borrar el jar viejo cuando sale una versión nueva del plugin. Pasó al copiar el bot de Windows a Linux en un zip. Arreglo, desde la carpeta del bot: `sudo chown -R 322:322 plugins` y `docker compose restart lavalink`. Borrar la carpeta no sirve: Docker la vuelve a crear a nombre de root.
- **Logs** (`src/core/client/logger.ts`, 2026-11-21): colores solo en la consola (antes los archivos guardaban los códigos `ESC[35m`), `logs/error.log` solo con errores (antes era una copia de `combined.log`) y rotación a 5 MB con 3 archivos por log (`combined.log` es el más nuevo, después `combined1.log` y `combined2.log`). Los de Docker (`docker compose logs`) tienen tope desde 2026-12-08: 3 archivos de 10 MB por contenedor (`x-logging` en `docker-compose.yml`). El log de arranque `[Config]` nombra qué variables de entorno pisan a `config/config.yml` (antes decía ".env", pero en Docker la que pisa es `lavalinkHost` del compose).
- **CI** (`.github/workflows/ci.yml`, 2026-11-22): en cada PR a Development y main corre `bun install --frozen-lockfile` (falla si el parche de moonlink no se aplica), `bun run typecheck`, `bun test`, `docker build` del bot y `shellcheck` de los scripts. Sin secretos. Los workflows usan `actions/checkout@v7` (Node 24; la v4 corría en Node 20, que GitHub retira). Lo pendiente (fase 2 y Dependabot) está en la etapa 2.
- **Base de datos compartida** (`src/core/db/database.ts`, 2026-11-24): el bot corre en dos PCs por turnos (la del dueño y la de un amigo) y cada una tenía su `data/bot.db`, así que los favoritos se perdían entre turnos. Ahora la base usa `Bun.SQL`, que habla SQLite y Postgres con el mismo código: con `DATABASE_URL` en el `.env` usa un Postgres compartido (Supabase, Session pooler, con TLS si la base no es local) y sin ella sigue con `data/bot.db`. Todas las consultas pasaron a ser asíncronas; si la base no responde al crear el reproductor, se usa el volumen del bot en vez de fallar. `src/scripts/migrarDb.ts` copia uno o más `bot.db` a la base nueva sin duplicar. Los tests de la base corren contra SQLite y, con `TEST_DATABASE_URL`, también contra Postgres. Ojo: con las dos PCs prendidas a la vez siguen siendo dos copias del mismo shard respondiendo los mismos comandos (respuestas que fallan en una, voz que se pisa); la base compartida no arregla eso. Desde el 2026-11-29 producción corre en un solo servidor con SQLite; la opción de Postgres sigue para quien la quiera.
- **Configuración aparte de los secretos** (`src/core/config.ts`, 2026-11-26): el `.env` queda solo con secretos (`token`, `lavalinkPassword`, `YT_CIPHER_TOKEN`, `DATABASE_URL`). Lo demás va en `config/config.yml` (base: `config/config.example.yml`): `discord.clientId`, `discord.ownerId`, `discord.devGuildId`, `lavalink.host`/`port`/`secure` y `lavalink.youtubePluginChannel` (lo lee `lavalink-entrypoint.sh`). Se monta la **carpeta** `config/` y no el archivo: si falta, Docker crea una carpeta vacía (inofensivo) y no una carpeta con el nombre del archivo. Compatibilidad: un `.env` viejo sigue andando, porque una variable con el nombre de antes le gana al archivo (así también docker-compose fija `lavalinkHost=lavalink`). Los IDs tienen que ir entre comillas: sin comillas YAML los redondea, y el bot no arranca y lo dice. Se quitó `prefix`, que no se usaba.
- No probado aún: mover el bot de canal con música sonando.

---

## Fuera de alcance (por ahora)

- Volver a NodeLink (Lavalink funciona).
- Playlists compartidas entre usuarios; importar playlists de Spotify.
- Letras de canciones.

## Ideas sueltas (no planificadas)

_Anotar acá antes de empezarlas._

- Tarjeta "Escuchando" generada como imagen: Discord no deja elegir el tamaño de la imagen de un embed. Si se quiere controlar el tamaño de la portada, que sea una imagen propia con varios datos (portada, título, artista, progreso, loop…) y no solo la portada achicada (se probó con `sharp`, 2026-11-15, y no convenció). Requiere `sharp` o un canvas y subir la imagen en cada canción.
- Hilo "¿Cómo ejecuto el bot?" en Discord: corregir o borrar el mensaje "DEPRECATED bun→npm, lavalink→nodelink" (ya no es cierto).

---

## Historial (etapas terminadas)

Resumen de lo hecho y de las decisiones que conviene recordar. El detalle de cada cambio está en los PRs y en el historial de este archivo.

- **Mudanza al repo público SpiderSound** (PR #38): un solo commit, **sin secretos ni historial** de MultiPurposeBotTS (tenía secretos versionados). Ejemplos `.env.example` y `application.example.yml`, puertos cerrados (Lavalink solo en `127.0.0.1`), `/pause` y `/remove` traídos del código viejo. MultiPurposeBotTS queda privado, no hace falta archivarlo.
- **Bun** (PR #40): Bun ejecuta `src/` directo (sin `tsc` ni `dist/`), `bun.lock` en lugar de `package-lock.json`, imagen `oven/bun`. Se quitaron `dotenv`, `node-fetch`, `@discordjs/voice` y `tsx`.
- **Plugin de YouTube automatizado**: `lavalink-entrypoint.sh` resuelve la última versión del canal elegido (`release` o `dev`) desde `maven-metadata.xml` y la pasa por `YOUTUBE_PLUGIN_VERSION` / `YOUTUBE_PLUGIN_SNAPSHOT` (no reescribe `application.yml`, que tiene secretos). Si falla, queda la versión fija con un aviso `[YouTubePlugin]`. No se usaron variables `LAVALINK_PLUGINS_N_...` porque Spring reemplaza la lista de plugins entera.
- **Base de datos**: `BotDatabase` (`src/core/db/database.ts`) con favoritos, playlists y `guild_settings`; SQLite en `data/bot.db` o Postgres con `DATABASE_URL` (`Bun.SQL`, mismo código). Botón ❤️ para guardar favoritos aunque no estés en el canal de voz.
- **Favoritos y playlists** (PRs #47 a #49, experimentales 🧪): `/favorites play · ver · agregar` y `/playlist crear · agregar · play · ver · renombrar · borrar` (25 playlists de 100 canciones por usuario), con menús de Discord sobre collectors de discord.js; no hizo falta un controlador de interfaces nuevo.
- **Interfaz "Escuchando"** (PR #52): barra de progreso **descartada** (editar cada pocos segundos serían miles de llamadas por hora, cerca de los límites de Discord); "Termina" usa `<t:…:R>`, que Discord actualiza solo. Embed verde o gris según pausa, edición en el lugar con eventos de moonlink (`PlayerMessage.update`), avisos de cola que se borran solos al minuto.
- **Detalles pulidos**: `titleCleaner` con 34 tests (PR #44); intents reducidos a `Guilds` y `GuildVoiceStates`; tests en `test/` con la misma estructura que `src/`; `/loop`, `/shuffle`, `/move`, `/volume` (con volumen por servidor), `/queue` paginada, `/help` y `/ping` (PR #50); sesión de Lavalink reanudable (`resume: true`, `PlayerMessage.adopt`); logs `[PlayerMessage]` y `[Servidores]` (PRs #43 y #50); avisos a `#notificaciones-bot` (PR #51).
- **Bot en inglés** (v3.6.0, 2026-11-26): textos en `src/i18n/es.ts` y `en.ts` (el tipo `Texts` avisa si falta uno), comandos con nombre base en inglés y localización al español, idioma por servidor con `/language` y aviso bilingüe al entrar a un servidor (Discord pone `en-US` en los servidores que no son "Comunidad"), `README.en.md`. Lo que falta de esta etapa (logs en inglés) pasó a la etapa 1.
