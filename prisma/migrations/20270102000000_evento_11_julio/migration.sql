-- Manicuristas Imparables moves from Sunday 27 June to Sunday 11 July 2027 (the team, 2027-01-02: «11 de julio, cambia
-- todo; la preventa va hasta el viernes 9 de julio»): the same day of the week and the same hours, two weeks later —
-- and the pre-sale, which closed on Friday 25 June at 23:59, closes on Friday 9 July at 23:59 (two weeks later too).
--   1. Its words, wherever the team or a migration wrote them — the event's name and texts (and its recordings' last
--      day), its page (landingBlocks), its sales page, its info pages, its versions, its ticket types, its broadcasts
--      not sent yet and its sequences' steps: the days around it move with it — 24–30 June → 8–14 July, and the
--      month after (the replay's 30 days) 26–31 July → 9–14 August (first, so nothing moves twice) — written out or
--      as ISO days. A day inside a longer number stays as it is: «14 de julio» is not «4 de julio».
--   2. The moments tied to the congress's week: a ticket type's or a version's opening or closing between 24 June and
--      7 July (Bogotá) — the pre-sale's close (25 June 23:59), the full price's (27 June 08:00) —, fourteen days later.
--   3. The link page's links that name the congress: their days, the same way.
--   4. The event itself: startsAt, endsAt and its days (scheduleDays), fourteen days later.
-- Only for an IMPARABLES event still on 27 June (Bogotá): the event is found by that day in every step, and its day
-- moves last, so this runs once. The three helpers go away at the end. Broadcasts keep their send times: the ones tied
-- to the event follow its day by themselves; any sent at a fixed hour around the old week is the team's to move.

CREATE OR REPLACE FUNCTION imp_mover_julio(t text) RETURNS text LANGUAGE plpgsql IMMUTABLE AS $f$
DECLARE
  pares text[][] := ARRAY[
    -- The month after the congress (its replay), first.
    ['26 de julio', '9 de agosto'], ['27 de julio', '10 de agosto'], ['28 de julio', '11 de agosto'],
    ['29 de julio', '12 de agosto'], ['30 de julio', '13 de agosto'], ['31 de julio', '14 de agosto'],
    ['2027-07-26', '2027-08-09'], ['2027-07-27', '2027-08-10'], ['2027-07-28', '2027-08-11'],
    ['2027-07-29', '2027-08-12'], ['2027-07-30', '2027-08-13'], ['2027-07-31', '2027-08-14'],
    -- Two days written together (from when it lasted two).
    ['27 y lunes 28 de junio', '11 y lunes 12 de julio'], ['27 y 28 de junio', '11 y 12 de julio'],
    ['27 & 28 de junio', '11 & 12 de julio'], ['27 & 28 Junio', '11 & 12 Julio'], ['27 & 28 junio', '11 & 12 julio'],
    -- The week of the congress.
    ['24 de junio', '8 de julio'], ['25 de junio', '9 de julio'], ['26 de junio', '10 de julio'],
    ['27 de junio', '11 de julio'], ['28 de junio', '12 de julio'], ['29 de junio', '13 de julio'],
    ['30 de junio', '14 de julio'], ['27 de Junio', '11 de Julio'], ['27 DE JUNIO', '11 DE JULIO'],
    ['27 Junio', '11 Julio'], ['27 JUNIO', '11 JULIO'], ['27 junio', '11 julio'],
    ['27/06/2027', '11/07/2027'], ['27/06', '11/07'],
    ['2027-06-24', '2027-07-08'], ['2027-06-25', '2027-07-09'], ['2027-06-26', '2027-07-10'],
    ['2027-06-27', '2027-07-11'], ['2027-06-28', '2027-07-12'], ['2027-06-29', '2027-07-13'],
    ['2027-06-30', '2027-07-14']
  ];
  i int;
BEGIN
  IF t IS NULL THEN
    RETURN NULL;
  END IF;
  FOR i IN 1 .. array_length(pares, 1) LOOP
    -- Not after another digit: «14 de junio» and «2027-06-14» stay.
    t := regexp_replace(t, '(^|[^0-9])' || pares[i][1], '\1' || pares[i][2], 'g');
  END LOOP;
  RETURN t;
END
$f$;

-- A moment in the congress's week as it stands (24 June – 7 July, Bogotá), fourteen days later; any other, as it is.
CREATE OR REPLACE FUNCTION imp_mover_semana(m timestamp) RETURNS timestamp LANGUAGE sql IMMUTABLE AS $f$
  SELECT CASE WHEN m >= TIMESTAMP '2027-06-24 05:00:00' AND m < TIMESTAMP '2027-07-08 05:00:00' THEN m + INTERVAL '14 days' ELSE m END
$f$;

CREATE OR REPLACE FUNCTION imp_evento_27_junio() RETURNS SETOF text LANGUAGE sql STABLE AS $f$
  SELECT "id" FROM "Event"
  WHERE "theme" = 'IMPARABLES' AND "startsAt" >= TIMESTAMP '2027-06-27 05:00:00' AND "startsAt" < TIMESTAMP '2027-06-28 05:00:00'
$f$;

UPDATE "TicketType"
SET "name" = imp_mover_julio("name"),
    "description" = imp_mover_julio("description"),
    "stageNote" = imp_mover_julio("stageNote"),
    "hideUntil" = imp_mover_semana("hideUntil"),
    "hideAfter" = imp_mover_semana("hideAfter")
WHERE "eventId" IN (SELECT imp_evento_27_junio());

UPDATE "LandingVersion"
SET "title" = imp_mover_julio("title"),
    "subtitle" = imp_mover_julio("subtitle"),
    "priceLabel" = imp_mover_julio("priceLabel"),
    "specialPrices" = imp_mover_julio("specialPrices"::text)::jsonb,
    "startsAt" = imp_mover_semana("startsAt"),
    "endsAt" = imp_mover_semana("endsAt")
WHERE "eventId" IN (SELECT imp_evento_27_junio());

UPDATE "InfoPage"
SET "title" = imp_mover_julio("title"),
    "intro" = imp_mover_julio("intro"),
    "blocks" = imp_mover_julio("blocks"::text)::jsonb
WHERE "eventId" IN (SELECT imp_evento_27_junio());

UPDATE "EmailBroadcast"
SET "subject" = imp_mover_julio("subject"),
    "bodyText" = imp_mover_julio("bodyText"),
    "bodyHtml" = imp_mover_julio("bodyHtml")
WHERE "eventId" IN (SELECT imp_evento_27_junio()) AND "status" IN ('DRAFT', 'QUEUED');

UPDATE "WhatsAppBroadcast"
SET "variableMapping" = imp_mover_julio("variableMapping"::text)::jsonb
WHERE "eventId" IN (SELECT imp_evento_27_junio()) AND "status" IN ('DRAFT', 'QUEUED');

UPDATE "SequenceStep"
SET "subject" = imp_mover_julio("subject"),
    "bodyHtml" = imp_mover_julio("bodyHtml"),
    "buttonText" = imp_mover_julio("buttonText"),
    "variableMapping" = imp_mover_julio("variableMapping"::text)::jsonb
WHERE "sequenceId" IN (SELECT "id" FROM "Sequence" WHERE "eventId" IN (SELECT imp_evento_27_junio()));

-- The link page (nailfest.lat/links): a link that names the congress, its days back too.
UPDATE "LinkPageLink"
SET "title" = imp_mover_julio("title")
WHERE "title" ILIKE '%imparables%' AND EXISTS (SELECT 1 FROM imp_evento_27_junio());

-- Last, the event: its words, and its day two weeks later.
UPDATE "Event"
SET "name" = imp_mover_julio("name"),
    "publicName" = imp_mover_julio("publicName"),
    "subtitle" = imp_mover_julio("subtitle"),
    "description" = imp_mover_julio("description"),
    "virtualAccessInstructions" = imp_mover_julio("virtualAccessInstructions"),
    "ctaNote" = imp_mover_julio("ctaNote"),
    "closingText" = imp_mover_julio("closingText"),
    "registerButtonLabel" = imp_mover_julio("registerButtonLabel"),
    "confirmationEmailHtml" = imp_mover_julio("confirmationEmailHtml"),
    "confirmationEmailSubject" = imp_mover_julio("confirmationEmailSubject"),
    "shareText" = imp_mover_julio("shareText"),
    "confirmationTips" = ARRAY(SELECT imp_mover_julio(x) FROM unnest("confirmationTips") WITH ORDINALITY AS u(x, n) ORDER BY n),
    "salesPageContent" = imp_mover_julio("salesPageContent"::text)::jsonb,
    "landingBlocks" = imp_mover_julio("landingBlocks"::text)::jsonb,
    "scheduleDays" = imp_mover_julio("scheduleDays"::text)::jsonb,
    "recordings" = imp_mover_julio("recordings"::text)::jsonb,
    "startsAt" = "startsAt" + INTERVAL '14 days',
    "endsAt" = "endsAt" + INTERVAL '14 days'
WHERE "id" IN (SELECT imp_evento_27_junio());

DROP FUNCTION imp_evento_27_junio();
DROP FUNCTION imp_mover_semana(timestamp);
DROP FUNCTION imp_mover_julio(text);
