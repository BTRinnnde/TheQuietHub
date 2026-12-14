-- One row per page view before aggregation. Optional date filter goes in WHERE.
WITH views AS (
 SELECT v.id, v.source, v.landing, COUNT(c.platform)>0 AS any_click,
        MAX(CASE WHEN c.platform IN ('spotify','apple-music') THEN 1 ELSE 0 END) AS converted
 FROM tqh_views v LEFT JOIN tqh_choices c ON c.view_id=v.id
 WHERE v.created_at < unixepoch()-300
 GROUP BY v.id,v.source,v.landing
)
SELECT source,landing,COUNT(*) AS page_views,SUM(converted) AS primary_views,
       ROUND(100.0*AVG(converted),1) AS primary_pct,
       ROUND(100.0*AVG(any_click),1) AS overall_pct
FROM views GROUP BY source,landing ORDER BY page_views DESC;
