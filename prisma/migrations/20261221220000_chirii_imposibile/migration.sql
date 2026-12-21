-- 21.12.2026 (Rudy: chiria medie ieșea enormă): locuințe „de închiriat” cu peste 15.000 € pe lună sunt vânzări
-- (ex. „Investiție cu chiriaș existent”, 129.000 €; „Deja închiriată”, 76.000 €). Se trec la vânzare.
UPDATE "Anunt" SET "tranzactie" = 'vanzare'
WHERE "tranzactie" = 'inchiriere' AND "tip" IN ('apartament', 'casa', 'casa-vacanta') AND "pret" >= 15000;
