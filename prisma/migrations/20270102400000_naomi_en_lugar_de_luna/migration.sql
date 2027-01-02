-- Manicuristas Imparables (the team, 2027-01-02): Naomi Hernandez (@naomihdezk) takes The Luna Nails' place, with the same
-- talk idea — «Sin pena: conviértete en la influencer de tu propio negocio», whose title and subtitle stay as they are. In
-- an IMPARABLES event's page (landingBlocks) the agenda row and the speaker's card named «The Luna Nails» now name her, with her
-- Instagram and her line; her photo stays empty (her card shows her initials until the team adds it in «Contenido»). The
-- names in the «Lo que vas a resolver» section follow. Nothing moves: no time, no length, no order. A page that no longer has
-- The Luna Nails is not touched, so running it twice changes nothing more.

CREATE OR REPLACE FUNCTION imp_naomi(blocks jsonb) RETURNS jsonb LANGUAGE sql IMMUTABLE AS $f$
  SELECT coalesce(jsonb_agg(
    CASE
      WHEN b.value->>'type' = 'agenda' AND jsonb_typeof(b.value->'rows') = 'array' THEN
        jsonb_set(b.value, '{rows}', (
          SELECT coalesce(jsonb_agg(
            CASE WHEN r.value->>'instructor' ILIKE 'The Luna Nails%'
              THEN r.value || jsonb_build_object('instructor', 'Naomi Hernandez', 'handles', '@naomihdezk', 'photoUrl', '')
              ELSE r.value END ORDER BY r.ordinality), '[]'::jsonb)
          FROM jsonb_array_elements(b.value->'rows') WITH ORDINALITY AS r(value, ordinality)
        ))
      WHEN b.value->>'type' = 'people' AND jsonb_typeof(b.value->'items') = 'array' THEN
        jsonb_set(b.value, '{items}', (
          SELECT coalesce(jsonb_agg(
            CASE WHEN p.value->>'name' ILIKE 'The Luna Nails%'
              THEN p.value || jsonb_build_object('name', 'Naomi Hernandez', 'handle', '@naomihdezk', 'photoUrl', '',
                'tag', 'Manicurista, educadora y empresaria digital. Enseña a crecer tu negocio de uñas con marketing y a crear nuevas fuentes de ingreso, y la siguen más de 12 mil manicuristas.')
              ELSE p.value END ORDER BY p.ordinality), '[]'::jsonb)
          FROM jsonb_array_elements(b.value->'items') WITH ORDINALITY AS p(value, ordinality)
        ))
      ELSE b.value
    END ORDER BY b.ordinality), '[]'::jsonb)
  FROM jsonb_array_elements(blocks) WITH ORDINALITY AS b(value, ordinality)
$f$;

UPDATE "Event"
SET "landingBlocks" = replace(imp_naomi("landingBlocks")::text, 'The Luna Nails', 'Naomi Hernandez')::jsonb
WHERE "theme" = 'IMPARABLES'
  AND jsonb_typeof("landingBlocks") = 'array'
  AND "landingBlocks"::text LIKE '%The Luna Nails%';

DROP FUNCTION imp_naomi(jsonb);
