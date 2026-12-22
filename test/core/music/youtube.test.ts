import { describe, expect, test } from "bun:test";
import { withoutYouTubeList } from "../../../src/core/music/youtube.js";

describe("withoutYouTubeList", () => {
    test("un video con lista o radio queda solo con el video", () => {
        expect(withoutYouTubeList("https://www.youtube.com/watch?v=abc&list=RDabc&start_radio=1&index=2"))
            .toBe("https://www.youtube.com/watch?v=abc");
        expect(withoutYouTubeList("https://music.youtube.com/watch?v=abc&list=RDAMVMabc")).toBe("https://music.youtube.com/watch?v=abc");
        expect(withoutYouTubeList("https://m.youtube.com/watch?list=PL1&v=abc&t=30")).toBe("https://m.youtube.com/watch?v=abc&t=30");
        expect(withoutYouTubeList("https://youtu.be/abc?list=RDabc")).toBe("https://youtu.be/abc");
        expect(withoutYouTubeList("https://youtube.com/shorts/abc?list=PL1")).toBe("https://youtube.com/shorts/abc");
    });

    test("playlists puras, otros sitios y búsquedas vuelven igual", () => {
        for (const query of [
            "https://www.youtube.com/playlist?list=PL1",
            "https://www.youtube.com/watch?list=PL1",
            "https://www.youtube.com/embed/videoseries?list=PL1",
            "https://youtu.be/abc",
            "https://open.spotify.com/playlist/abc?list=1",
            "https://example.com/watch?v=abc&list=1",
            "linkin park numb",
        ]) expect(withoutYouTubeList(query)).toBe(query);
    });
});
