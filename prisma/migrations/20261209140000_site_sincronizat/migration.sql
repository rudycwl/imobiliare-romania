-- Preluarea anunțurilor noi de pe site-ul agenției, la 3 ore.
ALTER TABLE "Utilizator" ADD COLUMN "siteSincronizat" TEXT;

-- Rudy 09.12.2026 („OK, fa-o”), cu acordul scris al agenției (e-mail 09.12.2026): Grand Imob Expert, Cluj.
UPDATE "Utilizator" SET "siteSincronizat" = 'https://grandimobexpert.ro' WHERE "slug" = 'grand-imob-expert-7743a8' AND "tip" = 'agentie';
