-- Rudy 09.12.2026 („activeaza anuntul”, „este ok”): anunțul Grand Imob Expert cod 8017 (#317), oprit de filtrul de text, aprobat.
UPDATE "Anunt" SET "moderare" = 'ok', "motivModerare" = NULL
WHERE "id" = 317 AND "externId" = '8017' AND "moderare" = 'verificare';
