-- Manicuristas Imparables goes back from Sunday 4 July to Sunday 27 June 2027 (the team, 2026-11-23: «cambia todo de
-- vuelta para el 27 de junio»): 20261108000000_evento_4_julio the other way round — the same day of the week and the
-- same hours, a week earlier.
--   1. Its words, wherever the team or a migration wrote them — the event's name and texts (and, since 2026-11-09, its
--      recordings' last day), its page (landingBlocks), its sales page, its info pages, its versions, its ticket types,
--      its broadcasts not sent yet and its sequences' steps: the days around it move with it — 1–7 July → 24–30 June,
--      and then the month after (the replay's 30 days) 2–7 August → 26–31 July, so nothing moves twice — written out
--      or as ISO days. A day inside a longer number stays as it is: «14 de julio» is not «4 de julio».
--   2. The moments tied to the congress's week: a ticket type's or a version's opening or closing between 24 June and
--      7 July (Bogotá) — the ones 20261108 moved, and any the team set around the new day since —, seven days earlier.
--   3. The link page's links that name the congress: their days, the same way.
--   4. The event itself: startsAt, endsAt and its days (scheduleDays), seven days earlier.
-- Only for an IMPARABLES event still on 4 July (Bogotá): the event is found by that day in every step, and its day
-- moves last, so this runs once. The three helpers go away at the end. Broadcasts keep their send times, as they did
-- on the way there: the ones tied to the event follow its day by themselves.

CREATE OR REPLACE FUNCTION imp_volver_junio(t text) RETURNS text LANGUAGE plpgsql IMMUTABLE AS $f$
DECLARE
  pares text[][] := ARRAY[
    -- Two days written together (from when it lasted two).
    ['4 y lunes 5 de julio', '27 y lunes 28 de junio'], ['4 y 5 de julio', '27 y 28 de junio'],
    ['4 & 5 de julio', '27 & 28 de junio'], ['4 & 5 Julio', '27 & 28 Junio'], ['4 & 5 julio', '27 & 28 junio'],
    -- The week of the congress.
    ['1 de julio', '24 de junio'], ['2 de julio', '25 de junio'], ['3 de julio', '26 de junio'],
    ['4 de julio', '27 de junio'], ['5 de julio', '28 de junio'], ['6 de julio', '29 de junio'],
    ['7 de julio', '30 de junio'], ['4 de Julio', '27 de Junio'], ['4 DE JULIO', '27 DE JUNIO'],
    ['4 Julio', '27 Junio'], ['4 JULIO', '27 JUNIO'], ['4 julio', '27 junio'],
    ['04/07/2027', '27/06/2027'], ['04/07', '27/06'],
    ['2027-07-01', '2027-06-24'], ['2027-07-02', '2027-06-25'], ['2027-07-03', '2027-06-26'],
    ['2027-07-04', '2027-06-27'], ['2027-07-05', '2027-06-28'], ['2027-07-06', '2027-06-29'],
    ['2027-07-07', '2027-06-30'],
    -- The month after the congress (its replay), last.
    ['2 de agosto', '26 de julio'], ['3 de agosto', '27 de julio'], ['4 de agosto', '28 de julio'],
    ['5 de agosto', '29 de julio'], ['6 de agosto', '30 de julio'], ['7 de agosto', '31 de julio'],
    ['2027-08-02', '2027-07-26'], ['2027-08-03', '2027-07-27'], ['2027-08-04', '2027-07-28'],
    ['2027-08-05', '2027-07-29'], ['2027-08-06', '2027-07-30'], ['2027-08-07', '2027-07-31']
  ];
  i int;
BEGIN
  IF t IS NULL THEN
    RETURN NULL;
  END IF;
  FOR i IN 1 .. array_length(pares, 1) LOOP
    -- Not after another digit: «14 de julio» and «2027-07-14» stay.
    t := regexp_replace(t, '(^|[^0-9])' || pares[i][1], '\1' || pares[i][2], 'g');
  END LOOP;
  RETURN t;
END
$f$;

-- A moment in the congress's week as it stands (24 June – 7 July, Bogotá), a week earlier; any other, as it is.
CREATE OR REPLACE FUNCTION imp_volver_semana(m timestamp) RETURNS timestamp LANGUAGE sql IMMUTABLE AS $f$
  SELECT CASE WHEN m >= TIMESTAMP '2027-06-24 05:00:00' AND m < TIMESTAMP '2027-07-08 05:00:00' THEN m - INTERVAL '7 days' ELSE m END
$f$;

CREATE OR REPLACE FUNCTION imp_evento_4_julio() RETURNS SETOF text LANGUAGE sql STABLE AS $f$
  SELECT "id" FROM "Event"
  WHERE "theme" = 'IMPARABLES' AND "startsAt" >= TIMESTAMP '2027-07-04 05:00:00' AND "startsAt" < TIMESTAMP '2027-07-05 05:00:00'
$f$;

UPDATE "TicketType"
SET "name" = imp_volver_junio("name"),
    "description" = imp_volver_junio("description"),
    "stageNote" = imp_volver_junio("stageNote"),
    "hideUntil" = imp_volver_semana("hideUntil"),
    "hideAfter" = imp_volver_semana("hideAfter")
WHERE "eventId" IN (SELECT imp_evento_4_julio());

UPDATE "LandingVersion"
SET "title" = imp_volver_junio("title"),
    "subtitle" = imp_volver_junio("subtitle"),
    "priceLabel" = imp_volver_junio("priceLabel"),
    "specialPrices" = imp_volver_junio("specialPrices"::text)::jsonb,
    "startsAt" = imp_volver_semana("startsAt"),
    "endsAt" = imp_volver_semana("endsAt")
WHERE "eventId" IN (SELECT imp_evento_4_julio());

UPDATE "InfoPage"
SET "title" = imp_volver_junio("title"),
    "intro" = imp_volver_junio("intro"),
    "blocks" = imp_volver_junio("blocks"::text)::jsonb
WHERE "eventId" IN (SELECT imp_evento_4_julio());

UPDATE "EmailBroadcast"
SET "subject" = imp_volver_junio("subject"),
    "bodyText" = imp_volver_junio("bodyText"),
    "bodyHtml" = imp_volver_junio("bodyHtml")
WHERE "eventId" IN (SELECT imp_evento_4_julio()) AND "status" IN ('DRAFT', 'QUEUED');

UPDATE "WhatsAppBroadcast"
SET "variableMapping" = imp_volver_junio("variableMapping"::text)::jsonb
WHERE "eventId" IN (SELECT imp_evento_4_julio()) AND "status" IN ('DRAFT', 'QUEUED');

UPDATE "SequenceStep"
SET "subject" = imp_volver_junio("subject"),
    "bodyHtml" = imp_volver_junio("bodyHtml"),
    "buttonText" = imp_volver_junio("buttonText"),
    "variableMapping" = imp_volver_junio("variableMapping"::text)::jsonb
WHERE "sequenceId" IN (SELECT "id" FROM "Sequence" WHERE "eventId" IN (SELECT imp_evento_4_julio()));

-- The link page (nailfest.lat/links): a link that names the congress, its days back too.
UPDATE "LinkPageLink"
SET "title" = imp_volver_junio("title")
WHERE "title" ILIKE '%imparables%' AND EXISTS (SELECT 1 FROM imp_evento_4_julio());

-- Last, the event: its words, and its day a week earlier.
UPDATE "Event"
SET "name" = imp_volver_junio("name"),
    "publicName" = imp_volver_junio("publicName"),
    "subtitle" = imp_volver_junio("subtitle"),
    "description" = imp_volver_junio("description"),
    "virtualAccessInstructions" = imp_volver_junio("virtualAccessInstructions"),
    "ctaNote" = imp_volver_junio("ctaNote"),
    "closingText" = imp_volver_junio("closingText"),
    "registerButtonLabel" = imp_volver_junio("registerButtonLabel"),
    "confirmationEmailHtml" = imp_volver_junio("confirmationEmailHtml"),
    "confirmationEmailSubject" = imp_volver_junio("confirmationEmailSubject"),
    "shareText" = imp_volver_junio("shareText"),
    "confirmationTips" = ARRAY(SELECT imp_volver_junio(x) FROM unnest("confirmationTips") WITH ORDINALITY AS u(x, n) ORDER BY n),
    "salesPageContent" = imp_volver_junio("salesPageContent"::text)::jsonb,
    "landingBlocks" = imp_volver_junio("landingBlocks"::text)::jsonb,
    "scheduleDays" = imp_volver_junio("scheduleDays"::text)::jsonb,
    "recordings" = imp_volver_junio("recordings"::text)::jsonb,
    "startsAt" = "startsAt" - INTERVAL '7 days',
    "endsAt" = "endsAt" - INTERVAL '7 days'
WHERE "id" IN (SELECT imp_evento_4_julio());

DROP FUNCTION imp_evento_4_julio();
DROP FUNCTION imp_volver_semana(timestamp);
DROP FUNCTION imp_volver_junio(text);
