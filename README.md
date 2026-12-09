[![Ask DeepWiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/BrayanBCode/SpiderSound)

# 🕷️ Araña Sound

[English](README.en.md) · **Español**

![logo](https://github.com/BrayanBCode/SpiderBot/assets/134159765/527b4a22-a501-4ba1-b2bf-d7eefd0e9fa4)

**Araña Sound** es un bot de música para Discord hecho con **Bun**, **discord.js 14**, **moonlink.js 5** y **Lavalink 4**, todo en Docker. Reproduce desde YouTube y Spotify, con una cola interactiva y controles por botones.

🌐 **Web:** [spidersound.itsabsolutecorp.com](https://spidersound.itsabsolutecorp.com): invitación al bot, lista de comandos y guía para autoalojarlo.

> [!NOTE]
> Proyecto retomado. El plan de trabajo está en [`docs/ROADMAP.md`](docs/ROADMAP.md).

---

## 📦 Características

- 🎵 YouTube (búsqueda, links y playlists) y Spotify (canciones, álbumes, playlists públicas y artistas).
- 📃 Cola interactiva con paginación, `/playnext`, `/forceplay`, `/remove`, `/move`, `/loop`, `/shuffle` y `/volume` (con volumen por defecto por servidor).
- 🔁 Repetición de canción o de cola, mezclar, adelantar y retroceder.
- 🎚️ Mensaje "Escuchando" con botones y emojis propios (tema araña): muestra cuándo termina, la repetición, la siguiente y la cola, y se actualiza al pausar o cambiar algo.
- ❤️ Favoritos por usuario: el botón ❤️ guarda o quita la canción actual (solo lo ve quien lo pulsa).
- 📂 Playlists propias de cada usuario (hasta 25, de 100 canciones), también desde playlists de YouTube.
- 💤 Se desconecta solo por inactividad o si queda solo en el canal.

## 🎮 Comandos

| Comando | Qué hace |
|---|---|
| `/play` | Reproduce o agrega a la cola (texto o link, con autocompletado) |
| `/playnext` | Agrega la canción para que suene a continuación |
| `/forceplay` | Reproduce ya, saltando la actual |
| `/pause` · `/resume` | Pausa o reanuda la canción |
| `/skip` | Salta a la siguiente o a una posición de la cola (desde 1, como en `/queue`) |
| `/remove` | Quita una canción de la cola por su posición |
| `/move` | Mueve una canción de la cola a otra posición |
| `/queue` | Muestra la cola |
| `/loop` | Repetición: OFF, canción o cola (sin elegir, pasa a la siguiente) |
| `/shuffle` | Mezcla la cola |
| `/volume` | Volumen de 1 a 100; con `predeterminado`, el del servidor (requiere Gestionar el servidor) |
| `/clear` | Vacía la cola |
| `/forward` · `/backward` | Adelanta o retrocede segundos |
| `/stop` | Detiene y desconecta el bot |
| `/favoritos play` | Carga tus favoritos (❤️) en la cola; opcional: `cantidad` y `mezclar` |
| `/favoritos agregar` | Guarda una canción en tus favoritos (con búsqueda, o la que suena si no escribís nada) |
| `/favoritos ver` | Muestra tus favoritos (solo vos) y permite quitarlos |
| `/playlist crear` | Crea una playlist vacía |
| `/playlist agregar` | Agrega una canción, una playlist de YouTube entera o la que suena |
| `/playlist play` | Carga una playlist en la cola; opcional: `mezclar` |
| `/playlist ver` | Lista tus playlists, o las canciones de una con menú para quitarlas |
| `/playlist renombrar` · `/playlist borrar` | Cambia el nombre o borra una playlist (pide confirmación) |
| `/help` | Lista todos los comandos (se arma sola con los comandos cargados) |
| `/ping` | Muestra la latencia del bot en ms |
| `/idioma` | Muestra o cambia el idioma del bot en el servidor: español o inglés (cambiarlo requiere Gestionar el servidor) |

Los comandos que controlan la reproducción solo funcionan si estás en el mismo canal de voz que el bot.

**Idioma.** El bot responde en español o en inglés según el servidor. Si nadie lo eligió con `/idioma`, usa el idioma de Discord del servidor: Discord pone inglés a los servidores que no son Comunidad, así que al entrar a un servidor nuevo el bot avisa en los dos idiomas cómo cambiarlo. Los nombres de los comandos se ven en el idioma de Discord de cada usuario: con Discord en inglés, `/favoritos ver` aparece como `/favorites view` y `/idioma` como `/language`.

---

## 🚀 Puesta en marcha (Docker)

Requisitos: **Docker** con Docker Compose. El bot corre con **Bun** dentro de su contenedor: no hace falta instalar nada más.

### Antes de empezar: tu app en el Developer Portal

En el [Developer Portal](https://discord.com/developers/applications) creá una aplicación (o usá una que ya tengas) y revisá:

- **Bot → Privileged Gateway Intents**: no hace falta activar ninguno. El bot solo usa intents comunes (servidores y canales de voz).
- **Bot → Authorization Flow**: **Requires OAuth2 Code Grant** tiene que quedar **apagado** (si no, la invitación falla). **Public Bot** prendido si querés que otros lo inviten a sus servidores; apagado si es solo para vos.
- **Bot → Token**: el `token` del `.env` (con *Reset Token*). No lo compartas ni lo subas a ningún lado.
- **General Information → Application ID**: es el `discord.clientId` de `config/config.yml`. Tu propio ID de usuario de Discord va en `discord.ownerId`.
- **Invitar el bot**: en **OAuth2 → URL Generator** marcá los scopes `bot` y `applications.commands`, y estos permisos: Ver canales, Enviar mensajes, Insertar enlaces, Leer el historial de mensajes, Usar emojis externos, Conectar y Hablar. Abrí la URL generada y elegí tu servidor.

### Instalación

Bajá el proyecto con git, no como ZIP: sin git, `update.sh` no puede actualizarlo después.

```bash
git clone https://github.com/BrayanBCode/SpiderSound.git
cd SpiderSound
```

1. **Configuración**

   ```bash
   cp .env.example .env
   cp config/config.example.yml config/config.yml
   cp application.example.yml application.yml
   ```

   - En `.env`, **solo los secretos**: el `token` de tu bot ([Developer Portal](https://discord.com/developers/applications)) y contraseñas propias para `lavalinkPassword` y `YT_CIPHER_TOKEN`.
   - En `config/config.yml`, lo que no es secreto: `discord.clientId` (Application ID) y, si querés, `discord.ownerId` y `discord.devGuildId`. Los IDs van **entre comillas**: sin comillas el número se redondea y el bot no arranca (lo avisa).
   - En `application.yml`: las mismas contraseñas en `server.password` y `plugins.youtube.remoteCipher.password`, y (opcional) el Client ID/Secret de una app de Spotify.
   - Plugin de YouTube: `lavalink.youtubePluginChannel` en `config/config.yml` elige qué versión baja Lavalink al arrancar: `release` (última estable) o `dev` (último snapshot). Vacío usa la versión fija de `application.yml`. La versión en uso aparece en `docker compose logs lavalink` (líneas `[YouTubePlugin]`). Si tu `application.yml` es anterior a este ajuste, copiá la línea del plugin de YouTube (con `${YOUTUBE_PLUGIN_VERSION:...}`) y su `snapshot` desde `application.example.yml`.

2. **Levantar**

   ```bash
   docker compose up --build -d
   ```

   Levanta cuatro contenedores: `yt-cipher` (descifrado de YouTube), `spotify-tokener` (token de Spotify para álbumes, playlists y artistas), `lavalink` (audio) y `discord-bot`. El bot espera a que Lavalink responda (healthcheck) antes de arrancar. Después de cambiar el código, el mismo comando reconstruye la imagen del bot.

   Los slash commands se registran solos cada vez que el bot arranca.

   Los favoritos y las playlists se guardan en `data/bot.db` (SQLite), en la carpeta `data/` del proyecto. Si movés el bot a otra PC, copiá esa carpeta.

   Si el bot corre en más de una PC (por turnos), los favoritos pueden vivir en una base compartida: ver [Base de datos compartida](#base-de-datos-compartida-opcional).

   Opcional: con `discord.devGuildId` en `config/config.yml` (ID de tu servidor, o una lista de varios), el bot crea ahí `#notificaciones-bot` y avisa arranques, servidores nuevos o perdidos, errores, advertencias y caídas de Lavalink. También registra `/dev` (`logs` y `estado`) solo en esos servidores, para el dueño (`discord.ownerId`) y los usuarios de `discord.devIds`. El canal es privado: solo lo ven el dueño del bot y los administradores (otros roles se agregan a mano). Necesita el permiso Gestionar canales.

### Base de datos compartida (opcional)

Por defecto cada instalación guarda favoritos, playlists y el volumen por servidor en su propio `data/bot.db`. Si el bot corre en más de una PC, cada una tendría datos distintos. Para que compartan los mismos, se usa una base Postgres en internet, por ejemplo [Supabase](https://supabase.com/dashboard) (tiene plan gratis):

1. Creá un proyecto. Elegí la región más cercana a las PCs del bot (para Argentina, São Paulo) y guardá la contraseña de la base.
2. En el proyecto: **Connect** → **Session pooler** → copiá la URI. Usá el *Session pooler* (no *Direct connection*, que solo anda con IPv6, ni *Transaction pooler*, que no admite las consultas preparadas que usa el bot).
3. Reemplazá `[YOUR-PASSWORD]` por la contraseña y pegala en el `.env` de **cada** PC:
   ```env
   DATABASE_URL="postgresql://postgres.xxxx:tu-contraseña@aws-0-sa-east-1.pooler.supabase.com:5432/postgres"
   ```
   La conexión va cifrada (TLS) solo. Es una contraseña: no la subas al repo ni la pegues en chats.
4. Si ya tenías datos, pasalos una vez (se pueden juntar varios `bot.db` y no se duplica nada):
   ```bash
   docker compose run --rm discord-bot bun src/scripts/migrarDb.ts data/bot.db data/bot-otra-pc.db
   ```
   Los archivos que pases tienen que estar dentro de `data/`. No se borran: guardalos como copia.
5. `docker compose up --build -d`. En el log aparece `[DB] Base lista: Postgres (...)`.

En el plan gratis, Supabase pausa la base si pasa una semana sin uso (avisa por mail antes). Mientras está pausada la música anda, pero favoritos y playlists dan error: se reactiva desde el panel.

### Actualizar

En la carpeta del proyecto:

```bash
./update.sh      # Linux / macOS
update.bat       # Windows (o doble clic)
```

El script baja la última versión del repo (`git pull`), las imágenes nuevas de Lavalink, yt-cipher y spotify-tokener, reconstruye el bot y reinicia solo lo que cambió. Borra las imágenes viejas del bot y al final espera a que el bot se conecte a Discord (hasta 90 s): si no lo logra o se reinicia solo, avisa y muestra dónde mirar. No toca `.env`, `config/config.yml`, `application.yml` ni `data/`.

- Necesita una carpeta clonada con git. Si la bajaste como ZIP, el script frena y muestra los comandos para convertirla una sola vez, sin tocar tu configuración.
- Si falta `.env` o `application.yml`, o si son carpetas (Docker las crea vacías cuando el bot se levanta antes de crear los archivos), frena antes de tocar nada y explica cómo arreglarlo.
- Si no hay `config/config.yml` (instalaciones anteriores a v3.6.0), avisa y sigue: el bot usa los valores viejos del `.env` (`botClientID`, `ownerID`, `DEV_GUILD_ID`, `lavalinkHost`, `lavalinkPort`, `lavalinkSecure`, `YOUTUBE_PLUGIN_CHANNEL`). Para pasarte al archivo nuevo, copiá `config/config.example.yml`, completalo y borrá esas líneas del `.env` (si quedan, le ganan al archivo).
- Si `./update.sh` dice `permission denied`, corré `chmod +x update.sh` una vez (o usá `sh update.sh`).

- Si cambiaron `.env.example`, `application.example.yml` o `config/config.example.yml`, avisa: compará con tus copias por si hay opciones nuevas.
- Si modificaste archivos del repo, frena antes de actualizar para no pisarlos (guardalos con `git stash`).
- Si había música sonando y solo se actualizó el bot, la retoma sola después del reinicio; si se actualizó Lavalink, la reproducción se corta.

### Desarrollo sin Docker (opcional)

Con [Bun](https://bun.sh) 1.4+ instalado: `bun install`, levantar solo Lavalink con `docker compose up -d lavalink` (en `config/config.yml`, `lavalink.host: localhost`, que es el valor por defecto) y correr el bot con `bun start`. Bun lee el `.env` solo y ejecuta TypeScript directo, sin compilar. Para revisar tipos: `bun run typecheck`; para los tests: `bun test`. Algunas dependencias llevan parches propios (`bun patch`): antes de actualizarlas, ver [`docs/PARCHES.md`](docs/PARCHES.md).

### Token de YouTube (OAuth)

YouTube pide iniciar sesión para reproducir. Con `refreshToken: ""` y `skipInitialization: false` en `application.yml`, al arrancar Lavalink muestra en `docker compose logs lavalink` un código para `https://www.google.com/device`. Autorizá con una **cuenta secundaria** (no la principal), copiá el refresh token que aparece en el log a `application.yml` y poné `skipInitialization: true`.

### Emojis de los botones

Los íconos están en [`assets/emojis/`](assets/emojis). Los IDs de [`src/core/buttons/emojis.ts`](src/core/buttons/emojis.ts) son los de la app original: si usás tu propio bot, subí esos PNG en *Developer Portal → tu app → Emojis* y reemplazá los IDs.

> [!WARNING]
> Nunca subas `.env` ni `application.yml`: tienen tokens y contraseñas. Ya están en `.gitignore`.

---

## 🤝 Patrocinador

El bot público corre 24/7 gracias a [**Absolute Corp**](https://itsabsolutecorp.com), que nos da el hosting.

---

## 📄 Licencia

Este proyecto usa la [licencia Apache 2.0](LICENSE): podés usarlo, modificarlo y redistribuirlo, **también con fines comerciales**.

Si redistribuís el código (tal cual o modificado), tenés que:

- Incluir una copia de la [licencia](LICENSE) y del archivo [NOTICE](NOTICE), que da el crédito a **BrayanBCode**.
- Marcar los archivos que cambiaste.
- No usar el nombre del autor para promocionar tu versión sin permiso.

## ✨ Autor

**BrayanBCode** — 🕸️ GitHub: [@BrayanBCode](https://github.com/BrayanBCode)
