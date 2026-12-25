import assert from 'node:assert/strict';
import test from 'node:test';
import { badgeUrl, encodeLabel, logoColor, toHtml, toMarkdown } from '../scripts/badge.js';
import { groupSlugs, loadCatalog, textBadges } from '../scripts/catalog.js';

const catalog = loadCatalog();

test('builds a badge URL with a logo', () => {
  assert.equal(
    badgeUrl({ title: 'React', slug: 'react', hex: '61DAFB' }),
    'https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black',
  );
});

test('leaves the logo out for text badges', () => {
  assert.ok(!badgeUrl({ title: 'AWS', slug: null, hex: '232F3E' }).includes('logo'));
});

test('escapes characters that Shields and Markdown treat specially', () => {
  assert.equal(encodeLabel('a-b_c d'), 'a--b__c%20d');
  assert.equal(encodeLabel('C# (x)'), 'C%23%20%28x%29');
  assert.match(toMarkdown({ title: 'a]b', hex: '000000' }), /^!\[a\\\]b\]/);
  assert.match(toHtml({ title: 'A"&<', hex: '000000' }), /alt="A&quot;&amp;&lt;"/);
});

test('picks a readable logo colour', () => {
  assert.equal(logoColor('000000'), 'white');
  assert.equal(logoColor('FFFF00'), 'black');
});

test('every slug in groups.json exists and is used once', () => {
  const known = new Set(catalog.map((b) => b.slug));
  const slugs = Object.values(groupSlugs).flat();
  assert.deepEqual(slugs.filter((s) => !known.has(s)), []);
  assert.deepEqual(slugs.filter((s, i) => slugs.indexOf(s) !== i), []);
});

test('text badges use a real group and a valid colour', () => {
  for (const b of textBadges) {
    assert.ok(b.group in groupSlugs, `${b.title}: unknown group ${b.group}`);
    assert.match(b.hex, /^[0-9A-F]{6}$/);
  }
});

test('every badge URL is valid and safe inside Markdown', () => {
  for (const b of catalog) {
    const url = badgeUrl(b);
    assert.equal(new URL(url).hostname, 'img.shields.io');
    assert.doesNotMatch(url, /[\s()|<>"]/, b.title);
  }
});
