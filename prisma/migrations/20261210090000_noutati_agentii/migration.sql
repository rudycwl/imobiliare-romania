-- Emailuri cu noutăți pentru agenții (/admin/noutati) și dezabonarea de la ele.
ALTER TABLE "Utilizator" ADD COLUMN "faraNoutati" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "Noutate" (
    "id" SERIAL NOT NULL,
    "subiect" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "butonText" TEXT,
    "butonLink" TEXT,
    "creatLa" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "trimisLa" TIMESTAMP(3),
    "destinatari" INTEGER NOT NULL DEFAULT 0,
    "trimise" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "Noutate_pkey" PRIMARY KEY ("id")
);

-- Prima noutate, pregătită pentru aprobare: ștergerea definitivă din cont (PR #187).
INSERT INTO "Noutate" ("subiect", "text", "butonText", "butonLink") VALUES (
  'Nou în contul CheiaMea: ștergi definitiv anunțurile vândute sau închiriate',
  'Bună ziua!

În contul CheiaMea, la „Anunțurile mele” → „Expirate sau retrase”, puteți acum șterge definitiv anunțurile vândute sau închiriate: fie câte unul („Șterge definitiv”), fie toate odată („Șterge toate”).

Anunțurile active trebuie întâi retrase. Un anunț șters nu mai este preluat din nou de pe site-ul dumneavoastră.',
  'Deschide anunțurile mele',
  'https://cheiamea.ro/cont'
);
