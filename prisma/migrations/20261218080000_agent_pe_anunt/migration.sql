-- Intermedia (Alba), acceptat de Rudy 17.12.2026: numele și telefonul agentului pe fiecare anunț, la agențiile care aleg asta.
ALTER TABLE "Utilizator" ADD COLUMN "agentPeAnunt" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Anunt" ADD COLUMN "agentNume" TEXT;
ALTER TABLE "Anunt" ADD COLUMN "agentTelefon" TEXT;
