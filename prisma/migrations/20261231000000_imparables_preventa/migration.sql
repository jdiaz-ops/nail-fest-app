-- Manicuristas Imparables' pre-sale (the team, 2026-12-30): «la etapa de $90.000 con 10.000 entradas, hasta el 25 de junio a
-- las 11:59 p. m., y a media noche sube a $150.000. Como es en línea, una entrada por compra.»
--   1. Its price stage of $90.000 (the one with a price stage's name in code, TicketType.stageSlug): its cap 10.000 places
--      (TicketType.stageCap), how many tickets can go out at all at least as many (TicketType.quantity — never fewer than
--      it had), and it closes on 25 June 2027 at 23:59 Bogotá (TicketType.hideAfter, in UTC: 26 June 04:59). The stage
--      after it is the full price, which takes over when this one closes — its price and its own date stay as they are.
--   2. One ticket per order on every price stage of the event (TicketType.minPerOrder / maxPerOrder = 1): each buyer gets
--      her own Zoom link.
-- Only for an IMPARABLES event held in June 2027 (Bogotá), and only the price stages of it; what it finds it sets to
-- these same values, so running it twice changes nothing more. It never touches what was sold: registrations and
-- payments stay as they are, and a stage that had sold out (stageSoldOutAt) stays closed.

UPDATE "TicketType" AS t
SET "stageCap" = 10000,
    "quantity" = GREATEST(t."quantity", 10000),
    "hideAfter" = TIMESTAMP '2027-06-26 04:59:00'
FROM "Event" AS e
WHERE t."eventId" = e."id"
  AND e."theme" = 'IMPARABLES'
  AND e."startsAt" >= TIMESTAMP '2027-06-01 05:00:00'
  AND e."startsAt" < TIMESTAMP '2027-07-01 05:00:00'
  AND t."stageSlug" IS NOT NULL
  AND t."price" = 90000;

UPDATE "TicketType" AS t
SET "minPerOrder" = 1,
    "maxPerOrder" = 1
FROM "Event" AS e
WHERE t."eventId" = e."id"
  AND e."theme" = 'IMPARABLES'
  AND e."startsAt" >= TIMESTAMP '2027-06-01 05:00:00'
  AND e."startsAt" < TIMESTAMP '2027-07-01 05:00:00'
  AND t."stageSlug" IS NOT NULL;
