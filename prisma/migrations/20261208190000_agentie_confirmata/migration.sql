-- Agențiile noi intră „în verificare” până confirmăm că CUI-ul e al unei agenții reale (Rudy, 08.12.2026:
-- „trebuie gasit o solutie de siguranta la inregistrare pentru agentii, ca sa nu poata o persoana fizica sa se inregistreze ca agentie”).
ALTER TABLE "Utilizator" ADD COLUMN "agentieConfirmataLa" TIMESTAMP(3);
ALTER TABLE "Utilizator" ADD COLUMN "anafDenumire" TEXT;
ALTER TABLE "Utilizator" ADD COLUMN "anafCaen" TEXT;
ALTER TABLE "Utilizator" ADD COLUMN "site" TEXT;
-- Agențiile existente rămân vizibile ca până acum.
UPDATE "Utilizator" SET "agentieConfirmataLa" = NOW() WHERE "tip" = 'agentie';
