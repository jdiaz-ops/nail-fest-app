// /links for Nail Fest 2027 (2026-12-18): the page itself says what a visitor wants first — the next event, its days, hours
// and place — so the links that only pointed to that (the sign-up form, «El lugar», «Horarios») are left out of the list,
// those about the event go under «Todo para tu visita» and every other one under «Conoce más de Nail Fest».
// Matched on the link's title as the admin wrote it (LinkPageLink.title), so nothing has to be marked in /admin/links.

const COVERED = /^\s*(formulario|el lugar|horarios?)\b/i;
const VISIT = /expositores confirmados|cronograma|embajadores/i;

export function groupLinks<T extends { title: string }>(links: T[]): { visit: T[]; more: T[] } {
  const visit: T[] = [];
  const more: T[] = [];
  for (const link of links) {
    if (COVERED.test(link.title)) continue;
    (VISIT.test(link.title) ? visit : more).push(link);
  }
  return { visit, more };
}
