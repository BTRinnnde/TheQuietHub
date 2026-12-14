SELECT v.landing,c.playlist,c.variant,COUNT(DISTINCT v.id) AS selecting_views,
 COUNT(DISTINCT CASE WHEN platform IN ('spotify','apple-music') THEN v.id END) AS primary_views,
 SUM(platform='spotify') AS spotify, SUM(platform='apple-music') AS apple_music,
 SUM(platform='youtube-music') AS youtube_music
FROM tqh_choices c JOIN tqh_views v ON c.view_id=v.id
WHERE v.created_at < unixepoch()-300
GROUP BY v.landing,c.playlist,c.variant ORDER BY selecting_views DESC;
