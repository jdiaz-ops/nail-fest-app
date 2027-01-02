-- Manicuristas Imparables (the team, 2027-01-02): three changes to who speaks, each person in the place the one before her
-- (or him) had — so no time, length or order moves:
--   · Karen Pinzón leaves; The Luna Nails (@thelunanails_) takes her place: «Sin pena: conviértete en la influencer de tu
--     propio negocio».
--   · Alejandro Salinas' finance slot goes to Diana (@finanzas_cond): «Glow up financiero para manicuristas: organiza tu
--     dinero desde hoy».
--   · Oskar Garzón leaves the speakers; Alejandro Salinas takes his slot with the talk on artificial intelligence: «IA para
--     tu negocio de uñas: responde, vende y organízate en la mitad del tiempo».
-- It changes, in an IMPARABLES event's page (landingBlocks): the agenda rows and the speakers' cards found by their names,
-- and the names in the «Lo que vas a resolver» section (`who`). The two new speakers have no photo yet: their cards show
-- their initials until the team adds them in «Contenido». Only for a page that still has Oskar (it's how this knows it has
-- not run): once he is gone, running it again changes nothing.

CREATE OR REPLACE FUNCTION imp_cambio_charlas(blocks jsonb) RETURNS jsonb LANGUAGE sql IMMUTABLE AS $f$
  SELECT coalesce(jsonb_agg(
    CASE
      WHEN b.value->>'type' = 'agenda' AND jsonb_typeof(b.value->'rows') = 'array' THEN
        jsonb_set(b.value, '{rows}', (
          SELECT coalesce(jsonb_agg(
            CASE
              WHEN r.value->>'instructor' ILIKE 'Karen%' THEN r.value || jsonb_build_object(
                'instructor', 'The Luna Nails', 'handles', '@thelunanails_', 'photoUrl', '',
                'topic', 'Sin pena: conviértete en la influencer de tu propio negocio',
                'text', 'Habla de tu negocio, muéstralo y recomiéndalo: cómo pasar de la pena a la visibilidad.')
              WHEN r.value->>'instructor' ILIKE 'Alejandro Salinas%' THEN r.value || jsonb_build_object(
                'instructor', 'Diana', 'handles', '@finanzas_cond', 'photoUrl', '',
                'topic', 'Glow up financiero para manicuristas: organiza tu dinero desde hoy',
                'text', 'Cuánto cobrar, cuánto gastas y cuánto te queda: un método sencillo para ordenar tu dinero desde hoy.')
              WHEN r.value->>'instructor' ILIKE 'Oskar%' THEN r.value || jsonb_build_object(
                'instructor', 'Alejandro Salinas', 'handles', '@salinas.beautybusiness', 'photoUrl', '/imparables/salinas.jpg',
                'topic', 'IA para tu negocio de uñas: responde, vende y organízate en la mitad del tiempo',
                'text', 'Herramientas y prompts listos para usar desde mañana.')
              ELSE r.value
            END ORDER BY r.ordinality), '[]'::jsonb)
          FROM jsonb_array_elements(b.value->'rows') WITH ORDINALITY AS r(value, ordinality)
        ))
      WHEN b.value->>'type' = 'people' AND jsonb_typeof(b.value->'items') = 'array' THEN
        jsonb_set(b.value, '{items}', (
          SELECT coalesce(jsonb_agg(
            CASE
              WHEN p.value->>'name' ILIKE 'Karen%' THEN p.value || jsonb_build_object(
                'name', 'The Luna Nails', 'handle', '@thelunanails_', 'photoUrl', '',
                'tag', 'Creadora de contenido de uñas con un mensaje claro: conviértete en la influencer de tu propio negocio. Habla de él, muéstralo, recomiéndalo y siéntete orgullosa de lo que haces.')
              WHEN p.value->>'name' ILIKE 'Alejandro Salinas%' THEN p.value || jsonb_build_object(
                'name', 'Diana', 'handle', '@finanzas_cond', 'photoUrl', '',
                'tag', 'Creadora de contenido de finanzas para manicuristas, con más de 32 mil seguidoras. Enseña a calcular precios y a organizar el dinero del negocio con plantillas y una calculadora de precios.')
              WHEN p.value->>'name' ILIKE 'Oskar%' THEN p.value || jsonb_build_object(
                'name', 'Alejandro Salinas', 'handle', '@salinas.beautybusiness', 'photoUrl', '/imparables/salinas.jpg',
                'tag', 'Asesor de negocios de belleza con la certificación IA for Business de IE University Madrid. Más de 300 cursos presenciales en 11 países y más de 500 capacitaciones en línea. Te enseña a usar la inteligencia artificial en tu negocio de uñas.')
              ELSE p.value
            END ORDER BY p.ordinality), '[]'::jsonb)
          FROM jsonb_array_elements(b.value->'items') WITH ORDINALITY AS p(value, ordinality)
        ))
      ELSE b.value
    END ORDER BY b.ordinality), '[]'::jsonb)
  FROM jsonb_array_elements(blocks) WITH ORDINALITY AS b(value, ordinality)
$f$;

UPDATE "Event"
SET "landingBlocks" = replace(
      replace(imp_cambio_charlas("landingBlocks")::text, 'Paula Chacón y Alejandro Salinas', 'Paula Chacón y Diana'),
      'Karen Pinzón', 'The Luna Nails')::jsonb
WHERE "theme" = 'IMPARABLES'
  AND jsonb_typeof("landingBlocks") = 'array'
  AND "landingBlocks"::text LIKE '%Oskar%';

DROP FUNCTION imp_cambio_charlas(jsonb);
