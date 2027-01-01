-- Nail Fest Bogotá moves from Saturday 27 and Sunday 28 February 2027 to Saturday 6 and Sunday 7 March 2027 (the team,
-- 2026-12-14, confirmed 2026-12-30: «Bogotá es 6 y 7 marzo 2027») — the same days of the week and the same hours, a week
-- later. Done the way 20261123000000_evento_27_junio moved the congress:
--   1. Its words, wherever the team or a migration wrote them — the event's name and texts, its page (landingBlocks), its
--      sales page, its info pages, its versions, its ticket types, its broadcasts not sent yet and its sequences' steps —:
--      «27 y 28 de febrero» → «6 y 7 de marzo», «Sábado 27» → «Sábado 6», ISO days, and so on. A day inside a longer number
--      stays as it is: «127 de febrero» is not «27 de febrero».
--   2. The moments tied to the event's week: a ticket type's or a version's opening or closing between 20 February and
--      1 March (Bogotá), a week later.
--   3. The link page's links that name Bogotá: their days, the same way.
--   4. The event itself: startsAt, endsAt and its days (scheduleDays), a week later.
-- Only for a NAIL_FEST_2027 event still on 27 February (Bogotá): the event is found by that day in every step, and its
-- day moves last, so this runs once — and does nothing when the team already moved it in the admin. Its address
-- (slug) stays, so the links already shared keep working. The helpers go away at the end. Broadcasts keep their send times,
-- as they did in 20261123: the ones tied to the event follow its day by themselves.

CREATE OR REPLACE FUNCTION nf_a_marzo(t text) RETURNS text LANGUAGE plpgsql IMMUTABLE AS $f$
DECLARE
  pares text[][] := ARRAY[
    -- The two days written together.
    ['Sábado 27 y domingo 28 de febrero', 'Sábado 6 y domingo 7 de marzo'], ['sábado 27 y domingo 28 de febrero', 'sábado 6 y domingo 7 de marzo'],
    ['27 y 28 de febrero', '6 y 7 de marzo'], ['27 y 28 de Febrero', '6 y 7 de Marzo'], ['27 y 28 DE FEBRERO', '6 Y 7 DE MARZO'],
    ['27 & 28 de febrero', '6 & 7 de marzo'], ['27 & 28 Febrero', '6 & 7 Marzo'], ['27 & 28 febrero', '6 & 7 marzo'],
    ['27 y 28 Febrero', '6 y 7 Marzo'], ['27 y 28 febrero', '6 y 7 marzo'], ['27 - 28 de febrero', '6 - 7 de marzo'],
    ['27 al 28 de febrero', '6 al 7 de marzo'],
    -- One day.
    ['27 de febrero', '6 de marzo'], ['28 de febrero', '7 de marzo'], ['27 de Febrero', '6 de Marzo'], ['28 de Febrero', '7 de Marzo'],
    ['27 DE FEBRERO', '6 DE MARZO'], ['28 DE FEBRERO', '7 DE MARZO'],
    -- The day of the week with its number.
    ['Sábado 27', 'Sábado 6'], ['Domingo 28', 'Domingo 7'], ['SÁBADO 27', 'SÁBADO 6'], ['DOMINGO 28', 'DOMINGO 7'],
    ['sábado 27', 'sábado 6'], ['domingo 28', 'domingo 7'],
    -- The month with the year.
    ['Febrero 2027', 'Marzo 2027'], ['febrero 2027', 'marzo 2027'], ['febrero de 2027', 'marzo de 2027'],
    -- As numbers.
    ['27/02/2027', '06/03/2027'], ['28/02/2027', '07/03/2027'], ['27/02', '06/03'], ['28/02', '07/03'],
    ['2027-02-27', '2027-03-06'], ['2027-02-28', '2027-03-07']
  ];
  i int;
BEGIN
  IF t IS NULL THEN
    RETURN NULL;
  END IF;
  FOR i IN 1 .. array_length(pares, 1) LOOP
    -- Not after another digit: «127 de febrero» and «2027-02-127» stay.
    t := regexp_replace(t, '(^|[^0-9])' || pares[i][1], '\1' || pares[i][2], 'g');
  END LOOP;
  RETURN t;
END
$f$;

-- A moment in the event's week as it stands (20 February – 1 March, Bogotá), a week later; any other, as it is.
CREATE OR REPLACE FUNCTION nf_una_semana_despues(m timestamp) RETURNS timestamp LANGUAGE sql IMMUTABLE AS $f$
  SELECT CASE WHEN m >= TIMESTAMP '2027-02-20 05:00:00' AND m < TIMESTAMP '2027-03-02 05:00:00' THEN m + INTERVAL '7 days' ELSE m END
$f$;

CREATE OR REPLACE FUNCTION nf_evento_27_febrero() RETURNS SETOF text LANGUAGE sql STABLE AS $f$
  SELECT "id" FROM "Event"
  WHERE "theme" = 'NAIL_FEST_2027' AND "startsAt" >= TIMESTAMP '2027-02-27 05:00:00' AND "startsAt" < TIMESTAMP '2027-02-28 05:00:00'
$f$;

UPDATE "TicketType"
SET "name" = nf_a_marzo("name"),
    "description" = nf_a_marzo("description"),
    "stageNote" = nf_a_marzo("stageNote"),
    "hideUntil" = nf_una_semana_despues("hideUntil"),
    "hideAfter" = nf_una_semana_despues("hideAfter")
WHERE "eventId" IN (SELECT nf_evento_27_febrero());

UPDATE "LandingVersion"
SET "title" = nf_a_marzo("title"),
    "subtitle" = nf_a_marzo("subtitle"),
    "priceLabel" = nf_a_marzo("priceLabel"),
    "specialPrices" = nf_a_marzo("specialPrices"::text)::jsonb,
    "startsAt" = nf_una_semana_despues("startsAt"),
    "endsAt" = nf_una_semana_despues("endsAt")
WHERE "eventId" IN (SELECT nf_evento_27_febrero());

UPDATE "InfoPage"
SET "title" = nf_a_marzo("title"),
    "intro" = nf_a_marzo("intro"),
    "blocks" = nf_a_marzo("blocks"::text)::jsonb
WHERE "eventId" IN (SELECT nf_evento_27_febrero());

UPDATE "EmailBroadcast"
SET "subject" = nf_a_marzo("subject"),
    "bodyText" = nf_a_marzo("bodyText"),
    "bodyHtml" = nf_a_marzo("bodyHtml")
WHERE "eventId" IN (SELECT nf_evento_27_febrero()) AND "status" IN ('DRAFT', 'QUEUED');

UPDATE "WhatsAppBroadcast"
SET "variableMapping" = nf_a_marzo("variableMapping"::text)::jsonb
WHERE "eventId" IN (SELECT nf_evento_27_febrero()) AND "status" IN ('DRAFT', 'QUEUED');

UPDATE "SequenceStep"
SET "subject" = nf_a_marzo("subject"),
    "bodyHtml" = nf_a_marzo("bodyHtml"),
    "buttonText" = nf_a_marzo("buttonText"),
    "variableMapping" = nf_a_marzo("variableMapping"::text)::jsonb
WHERE "sequenceId" IN (SELECT "id" FROM "Sequence" WHERE "eventId" IN (SELECT nf_evento_27_febrero()));

-- The link page (nailfest.lat/links): a link that names Bogotá, its days too.
UPDATE "LinkPageLink"
SET "title" = nf_a_marzo("title")
WHERE "title" ILIKE '%bogot%' AND EXISTS (SELECT 1 FROM nf_evento_27_febrero());

-- Last, the event: its words, and its day a week later.
UPDATE "Event"
SET "name" = nf_a_marzo("name"),
    "publicName" = nf_a_marzo("publicName"),
    "subtitle" = nf_a_marzo("subtitle"),
    "description" = nf_a_marzo("description"),
    "virtualAccessInstructions" = nf_a_marzo("virtualAccessInstructions"),
    "ctaNote" = nf_a_marzo("ctaNote"),
    "closingText" = nf_a_marzo("closingText"),
    "registerButtonLabel" = nf_a_marzo("registerButtonLabel"),
    "confirmationEmailHtml" = nf_a_marzo("confirmationEmailHtml"),
    "confirmationEmailSubject" = nf_a_marzo("confirmationEmailSubject"),
    "shareText" = nf_a_marzo("shareText"),
    "confirmationTips" = ARRAY(SELECT nf_a_marzo(x) FROM unnest("confirmationTips") WITH ORDINALITY AS u(x, n) ORDER BY n),
    "salesPageContent" = nf_a_marzo("salesPageContent"::text)::jsonb,
    "landingBlocks" = nf_a_marzo("landingBlocks"::text)::jsonb,
    "scheduleDays" = nf_a_marzo("scheduleDays"::text)::jsonb,
    "recordings" = nf_a_marzo("recordings"::text)::jsonb,
    "startsAt" = "startsAt" + INTERVAL '7 days',
    "endsAt" = "endsAt" + INTERVAL '7 days'
WHERE "id" IN (SELECT nf_evento_27_febrero());

DROP FUNCTION nf_evento_27_febrero();
DROP FUNCTION nf_una_semana_despues(timestamp);
DROP FUNCTION nf_a_marzo(text);
