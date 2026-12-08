-- Motivul pentru care ANAF n-a răspuns la înscrierea unei agenții (se vede în /admin/conturi).
ALTER TABLE "Utilizator" ADD COLUMN "anafEroare" TEXT;
