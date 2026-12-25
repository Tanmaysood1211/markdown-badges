export const STYLES = ['for-the-badge', 'flat', 'flat-square', 'plastic', 'social'];
const BASE = 'https://img.shields.io/badge/';

/** Shields writes dark text above this brightness; the logo follows the text. */
export function logoColor(hex) {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 255000 <= 0.69 ? 'white' : 'black';
}

/** Shields treats "-" and "_" as separators, so literal ones are doubled. */
export function encodeLabel(text) {
  return encodeURIComponent(text.replaceAll('-', '--').replaceAll('_', '__')).replace(
    /[()'!*]/g,
    (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase(),
  );
}

export function badgeUrl({ title, hex, slug }, style = STYLES[0]) {
  const logo = slug ? `&logo=${slug}&logoColor=${logoColor(hex)}` : '';
  return `${BASE}${encodeLabel(title)}-${hex}?style=${style}${logo}`;
}

export function toMarkdown(badge, style) {
  return `![${badge.title.replace(/[[\]\\|]/g, '\\$&')}](${badgeUrl(badge, style)})`;
}

export function toHtml(badge, style) {
  const esc = (s) =>
    s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
  return `<img alt="${esc(badge.title)}" src="${esc(badgeUrl(badge, style))}">`;
}
