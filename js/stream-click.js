(() => {
  const ANALYTICS_ENDPOINT =
    "https://quiet-hub-clicks.btrinnnde.workers.dev/event";

  const viewId = crypto.randomUUID();
  const page = window.location.pathname;

  const match = page.match(/^\/playlists\/([^/]+)(?:\/index\.html|\/)?$/);
  const playlist = match ? match[1] : "";
  let converted = false;

  // Keep only a coarse source in this tab, never click IDs or referrer URLs.
  function sourceForView() {
    const params = new URLSearchParams(location.search);
    const medium = (params.get("utm_medium") || "").toLowerCase();
    const source = (params.get("utm_source") || "").toLowerCase();
    const ref = document.referrer ? new URL(document.referrer) : null;
    if (["gclid", "gbraid", "wbraid"].some(key => params.get(key))) return "google-ads";
    if (/^(cpc|ppc|paid|paidsearch|paid_search|paid_social|display|cpm)$/.test(medium))
      return source === "google" ? "google-ads" : "other-paid";
    if (medium === "organic") return "organic-search";
    if (medium || source) return "other-campaign";
    if (!ref) return "direct-unknown";
    if (ref.origin === location.origin) {
      try {
        const previous = JSON.parse(sessionStorage.getItem("tqhSource"));
        if (previous && Date.now() - previous.time < 1800000) return previous.source;
      } catch {}
      return "internal-unknown";
    }
    return /(^|\.)(google\.(?:[a-z]{2,3}|com?\.[a-z]{2})|bing\.com|duckduckgo\.com|search\.yahoo\.com|ecosia\.org|brave\.com)$/.test(ref.hostname)
      ? "organic-search" : "referral";
  }
  const source = sourceForView();
  try {
    sessionStorage.setItem("tqhSource", JSON.stringify({source, time: Date.now()}));
  } catch {}

  // The /music/ redirect only hands off attribution to the homepage.
  if (document.currentScript?.hasAttribute("data-source-only")) return;

  function send(data) {
    const body = new URLSearchParams({
      view_id: viewId,
      page,
      source,
      playlist,
      ...data
    });

    let sent = false;
    try { sent = navigator.sendBeacon(ANALYTICS_ENDPOINT, body); } catch {}

    if (!sent) {
      fetch(ANALYTICS_ENDPOINT, {
        method: "POST",
        body,
        keepalive: true
      }).catch(() => {});
    }
  }

  // Record the page view.
  send({
    event: "view"
  });

  function getPlatform(href) {
    try {
      const host = new URL(href, window.location.href)
        .hostname
        .replace(/^www\./, "");

      if (
        host === "open.spotify.com" ||
        host.endsWith(".spotify.com")
      ) {
        return "spotify";
      }

      if (
        host === "music.apple.com" ||
        host.endsWith(".music.apple.com")
      ) {
        return "apple-music";
      }

      if (
        host === "music.youtube.com" ||
        host.endsWith(".music.youtube.com")
      ) {
        return "youtube-music";
      }

      return null;
    } catch {
      return null;
    }
  }

  function trackPlatformClick(event) {
    if (event.button !== (event.type === "auxclick" ? 1 : 0)) return;
    const link = event.target.closest("a[href]");

    if (!link) return;

    const platform = getPlatform(link.href);

    if (!platform) return;

    const linkPlaylist = link.getAttribute("data-stream-playlist") || "";

    send({
      event: "click",
      platform,
      variant: link.dataset.streamVariant || linkPlaylist || playlist || "unknown",
      ...(linkPlaylist ? { playlist: linkPlaylist } : {})
    });

    // Both ad platforms share one qualifying action per page view.
    if (converted || (platform !== "spotify" && platform !== "apple-music")) return;
    converted = true;
    try {
      window.tqhReportAdsConversion?.();
    } catch (error) {
      console.warn("Google Ads conversion failed", error);
    }
    if (typeof window.oaiq === "function") {
      window.oaiq("measure", "custom", { type: "custom" }, {
        custom_event_name: "apple-music_and_spotify"
      });
    }
  }

  document.addEventListener("click", trackPlatformClick, true);
  document.addEventListener("auxclick", trackPlatformClick, true);
})();
