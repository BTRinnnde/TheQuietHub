-- Read-only Cloudflare D1 report. Windows end five minutes ago.
-- Changes are percentage points. NULL rates indicate no views.
WITH base AS (
    SELECT playlist, COALESCE(clicked,0) AS clicked, spotify_clicked,
           CASE WHEN spotify_clicked > 0 OR apple_music_clicked > 0 THEN 1 ELSE 0 END AS converted,
           apple_music_clicked, youtube_music_clicked, unixepoch() - 300 - created_at AS age_s
    FROM page_views
    WHERE playlist <> '' AND created_at < unixepoch() - 300
),
stats AS (
    SELECT playlist,
        COUNT(*) AS page_views,
        SUM(converted) AS primary_views,
        ROUND(100.0*AVG(converted),1) AS primary_pct,
        100.0*AVG(CASE WHEN age_s <= 7*86400 THEN converted END) AS cw,
        100.0*AVG(CASE WHEN age_s > 7*86400 AND age_s <= 14*86400 THEN converted END) AS cpw,
        100.0*AVG(CASE WHEN age_s <= 30*86400 THEN converted END) AS cm,
        100.0*AVG(CASE WHEN age_s > 30*86400 AND age_s <= 60*86400 THEN converted END) AS cpm,
        SUM(clicked) AS clicked_platform,
        COUNT(*) - SUM(clicked) AS no_platform_click,
        ROUND(100.0 * AVG(clicked), 1) AS click_rate_pct,
        SUM(spotify_clicked) AS spotify,
        SUM(apple_music_clicked) AS apple_music,
        SUM(youtube_music_clicked) AS youtube_music,
        COUNT(CASE WHEN age_s <= 7*86400 THEN 1 END) AS views_7d,
        COUNT(CASE WHEN age_s > 7*86400 AND age_s <= 14*86400 THEN 1 END) AS prev_views_7d,
        100.0 * AVG(CASE WHEN age_s <= 7*86400 THEN clicked END) AS w,
        100.0 * AVG(CASE WHEN age_s > 7*86400 AND age_s <= 14*86400 THEN clicked END) AS pw,
        COUNT(CASE WHEN age_s <= 30*86400 THEN 1 END) AS views_30d,
        COUNT(CASE WHEN age_s > 30*86400 AND age_s <= 60*86400 THEN 1 END) AS prev_views_30d,
        100.0 * AVG(CASE WHEN age_s <= 30*86400 THEN clicked END) AS m,
        100.0 * AVG(CASE WHEN age_s > 30*86400 AND age_s <= 60*86400 THEN clicked END) AS pm
    FROM base
    GROUP BY playlist
)
SELECT playlist, page_views, primary_views, primary_pct,
       ROUND(cw,1) AS primary_7d_pct, ROUND(cpw,1) AS prev_primary_7d_pct,
       ROUND(cw-cpw,1) AS primary_change_7d_pp,
       ROUND(cm,1) AS primary_30d_pct, ROUND(cpm,1) AS prev_primary_30d_pct,
       ROUND(cm-cpm,1) AS primary_change_30d_pp,
       clicked_platform, no_platform_click,
       click_rate_pct, spotify, apple_music, youtube_music,
       views_7d, prev_views_7d,
       ROUND(w,1) AS ctr_7d_pct, ROUND(pw,1) AS prev_7d_pct,
       ROUND(w-pw,1) AS change_7d_pp,
       views_30d, prev_views_30d,
       ROUND(m,1) AS ctr_30d_pct, ROUND(pm,1) AS prev_30d_pct,
       ROUND(m-pm,1) AS change_30d_pp
FROM stats
ORDER BY page_views DESC;
