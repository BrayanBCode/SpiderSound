const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"]);

/**
 * Los links copiados de YouTube suelen traer una radio (`list`) que Lavalink carga entera.
 * Si el link apunta a un video, devuelve el link sin la lista; cualquier otro texto vuelve igual.
 */
export function withoutYouTubeList(query: string): string {
    if (!URL.canParse(query)) return query;

    const url = new URL(query);
    const isVideo = url.hostname === "youtu.be"
        ? url.pathname.length > 1
        : (url.pathname === "/watch" && url.searchParams.has("v")) || /^\/(shorts|live|embed)\/(?!videoseries)./.test(url.pathname);
    if (!YOUTUBE_HOSTS.has(url.hostname) || !isVideo || !url.searchParams.has("list")) return query;

    for (const param of ["list", "index", "start_radio"]) url.searchParams.delete(param);
    return url.toString();
}
