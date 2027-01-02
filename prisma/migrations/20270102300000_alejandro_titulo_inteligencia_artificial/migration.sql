-- Manicuristas Imparables (the team, 2027-01-02): Alejandro Salinas' talk is written out, «Inteligencia artificial para tu
-- negocio de uñas: responde, vende y organízate en la mitad del tiempo», not «IA para tu negocio de uñas: …». Only that
-- exact title, in an IMPARABLES event's page; running it twice changes nothing more.

UPDATE "Event"
SET "landingBlocks" = replace("landingBlocks"::text, 'IA para tu negocio de uñas: responde, vende y organízate en la mitad del tiempo', 'Inteligencia artificial para tu negocio de uñas: responde, vende y organízate en la mitad del tiempo')::jsonb
WHERE "theme" = 'IMPARABLES'
  AND "landingBlocks"::text LIKE '%IA para tu negocio de uñas: responde, vende y organízate en la mitad del tiempo%';
