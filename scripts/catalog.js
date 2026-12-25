import { readFileSync } from 'node:fs';
import * as icons from 'simple-icons';

const read = (name) =>
  JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'));

export const groupSlugs = Object.fromEntries(
  Object.entries(read('groups.json')).map(([name, slugs]) => [name, slugs.split(' ')]),
);
export const textBadges = read('text-badges.json');

const byTitle = (a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' });

export function loadCatalog() {
  const groupOf = new Map(
    Object.entries(groupSlugs).flatMap(([name, slugs]) => slugs.map((s) => [s, name])),
  );
  const branded = Object.values(icons).map(({ title, slug, hex }) => ({
    title,
    slug,
    hex,
    group: groupOf.get(slug) ?? null,
  }));
  return [...branded, ...textBadges.map((b) => ({ ...b, slug: null }))].sort(byTitle);
}
