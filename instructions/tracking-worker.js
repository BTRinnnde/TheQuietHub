// Production Worker fd195b5c. D1 binding: DB. This is the complete module.
const ALLOWED_ORIGINS = new Set([
  "https://thequiethub.com",
  "https://www.thequiethub.com"
]);

const CLICK_SQL = {
  "spotify": `
    INSERT INTO page_views
      (view_id, created_at, page, playlist, clicked,
       spotify_clicked, apple_music_clicked, youtube_music_clicked)
    VALUES (?, unixepoch(), ?, ?, 1, 1, 0, 0)
    ON CONFLICT(view_id) DO UPDATE SET
      clicked = 1,
      spotify_clicked = 1
  `,

  "apple-music": `
    INSERT INTO page_views
      (view_id, created_at, page, playlist, clicked,
       spotify_clicked, apple_music_clicked, youtube_music_clicked)
    VALUES (?, unixepoch(), ?, ?, 1, 0, 1, 0)
    ON CONFLICT(view_id) DO UPDATE SET
      clicked = 1,
      apple_music_clicked = 1
  `,

  "youtube-music": `
    INSERT INTO page_views
      (view_id, created_at, page, playlist, clicked,
       spotify_clicked, apple_music_clicked, youtube_music_clicked)
    VALUES (?, unixepoch(), ?, ?, 1, 0, 0, 1)
    ON CONFLICT(view_id) DO UPDATE SET
      clicked = 1,
      youtube_music_clicked = 1
  `
};

function cors(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");

    if (url.pathname === "/health" && request.method === "GET") {
      return new Response("ok");
    }

    if (url.pathname !== "/event") {
      return new Response("Not found", { status: 404 });
    }

    if (!origin || !ALLOWED_ORIGINS.has(origin)) {
      return new Response("Forbidden", { status: 403 });
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors(origin) });
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405, headers: cors(origin) });
    }

    try {
      const form = await request.formData();

      const event = String(form.get("event") || "");
      const viewId = String(form.get("view_id") || "");
      const page = String(form.get("page") || "");
      const playlist = String(form.get("playlist") || "");
      const platform = String(form.get("platform") || "");

      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(viewId)) {
        return new Response("Invalid view ID", { status: 400, headers: cors(origin) });
      }
      if (!page.startsWith("/") || page.length > 200 || !/^[a-zA-Z0-9/_\-.]+$/.test(page)) {
        return new Response("Invalid page", { status: 400, headers: cors(origin) });
      }
      if (playlist.length > 100 || (playlist && !/^[a-z0-9-]+$/.test(playlist))) {
        return new Response("Invalid playlist", { status: 400, headers: cors(origin) });
      }

      const source = form.get("source");
      const variant = form.get("variant") || playlist || "unknown";
      const slug = page.match(/^\/playlists\/([a-z0-9-]{1,80})(?:\/index\.html|\/)?$/);
      const landing = slug ? slug[1] : ["/","/index.html"].includes(page) ? "homepage" : "other-pages";
      const details = ["google-ads","other-paid","organic-search","direct-unknown","internal-unknown",
        "referral","other-campaign"].includes(source);
      const writes = [];
      if (details) {
        writes.push(env.DB.prepare("INSERT OR IGNORE INTO tqh_views(id,landing,source) VALUES(?,?,?)")
          .bind(viewId, landing, source));
      }

      if (event === "view") {
        writes.push(env.DB.prepare(`
          INSERT OR IGNORE INTO page_views
            (view_id, created_at, page, playlist)
          VALUES (?, unixepoch(), ?, ?)
        `)
          .bind(viewId, page, slug ? slug[1] : ""));
      } else if (event === "click") {
        const sql = CLICK_SQL[platform];
        if (typeof sql !== "string") {
          return new Response("Invalid platform", { status: 400, headers: cors(origin) });
        }
        if (details && /^[a-z0-9-]{1,80}$/.test(variant)) {
          writes.push(env.DB.prepare("INSERT OR IGNORE INTO tqh_choices(view_id,playlist,variant,platform) VALUES(?,?,?,?)")
            .bind(viewId, playlist || "unknown", variant, platform));
        }
        writes.push(env.DB.prepare(sql)
          .bind(viewId, page, slug ? slug[1] : ""));
      } else {
        return new Response("Invalid event", { status: 400, headers: cors(origin) });
      }

      await env.DB.batch(writes);
      return new Response(null, { status: 204, headers: cors(origin) });
    } catch {
      return new Response("Bad request", { status: 400, headers: cors(origin) });
    }
  }
};
