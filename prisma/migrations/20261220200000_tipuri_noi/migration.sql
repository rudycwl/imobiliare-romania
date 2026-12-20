-- Tipuri noi (cerute de Rudy, 20.12.2026): hală, casă de vacanță, clădire birouri.
-- Doar date: anunțurile existente al căror titlu începe cu tipul nou. Regula din cod: tipDinTitlu (src/lib/import-masa.ts).
UPDATE "Anunt" SET "tip" = 'hala' WHERE "tip" IN ('depozit', 'spatiu-comercial') AND "titlu" ~* '^\W*hal[aăĂe](\W|$)';
UPDATE "Anunt" SET "tip" = 'casa-vacanta' WHERE "tip" = 'casa' AND "titlu" ~* '^\W*(caban[aăĂ]|cas[aăĂ] de vacan[tțȚţ][aăĂ])(\W|$)';
UPDATE "Anunt" SET "tip" = 'cladire-birouri' WHERE "tip" IN ('spatiu-comercial', 'birouri') AND "titlu" ~* '^\W*cl[aăĂ]dire (de )?birouri(\W|$)';
