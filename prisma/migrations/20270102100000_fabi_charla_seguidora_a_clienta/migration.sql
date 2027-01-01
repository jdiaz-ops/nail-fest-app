-- Manicuristas Imparables (the team, 2027-01-02): Fabi Pinillo Martínez's talk is now called «De seguidora a clienta: el
-- sistema para llenar tu agenda» (it was «Agenda llena: estrategias y contenido que traen clientas»); its subtitle («Del
-- primer mensaje a la cita confirmada: qué publicar y cómo responder.») stays.
-- Only the exact old title, wherever it is written in an IMPARABLES event's page (landingBlocks) or its info pages;
-- an event that no longer has it is not touched, so running it twice changes nothing more.

UPDATE "Event"
SET "landingBlocks" = replace("landingBlocks"::text, 'Agenda llena: estrategias y contenido que traen clientas', 'De seguidora a clienta: el sistema para llenar tu agenda')::jsonb
WHERE "theme" = 'IMPARABLES'
  AND "landingBlocks"::text LIKE '%Agenda llena: estrategias y contenido que traen clientas%';

UPDATE "InfoPage"
SET "blocks" = replace("blocks"::text, 'Agenda llena: estrategias y contenido que traen clientas', 'De seguidora a clienta: el sistema para llenar tu agenda')::jsonb
WHERE "eventId" IN (SELECT "id" FROM "Event" WHERE "theme" = 'IMPARABLES')
  AND "blocks"::text LIKE '%Agenda llena: estrategias y contenido que traen clientas%';
