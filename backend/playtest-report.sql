SELECT mode, level, count(*) AS runs,
       round(avg(seconds)::numeric, 1) AS mean_seconds,
       round(avg(victims)::numeric, 2) AS mean_victims,
       round(avg((outcome = 'complete')::int)::numeric, 3) AS completion_rate,
       max(wave) AS highest_wave
FROM play_results
GROUP BY mode, level
ORDER BY mode, level;

SELECT mode, level, outcome, count(*) AS runs
FROM play_results
GROUP BY mode, level, outcome
ORDER BY mode, level, outcome;
