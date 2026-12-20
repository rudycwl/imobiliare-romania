-- Poza fiecărui agent al agenției (cerută de Rudy, 20.12.2026); apare pe anunțurile lui, lângă nume.
CREATE TABLE "PozaAgent" (
    "id" SERIAL NOT NULL,
    "proprietarId" TEXT NOT NULL,
    "nume" TEXT NOT NULL,
    "cheie" TEXT NOT NULL,
    "actualizatLa" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PozaAgent_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PozaAgent_cheie_key" ON "PozaAgent"("cheie");
CREATE UNIQUE INDEX "PozaAgent_proprietarId_nume_key" ON "PozaAgent"("proprietarId", "nume");
ALTER TABLE "PozaAgent" ADD CONSTRAINT "PozaAgent_proprietarId_fkey" FOREIGN KEY ("proprietarId") REFERENCES "Utilizator"("id") ON DELETE CASCADE ON UPDATE CASCADE;
