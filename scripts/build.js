import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { toMarkdown } from './badge.js';
import { groupSlugs, loadCatalog } from './catalog.js';

const root = new URL('../', import.meta.url);
const write = (path, text) => writeFileSync(new URL(path, root), text);
const SITE = 'https://tanmaysood1211.github.io/markdown-badges/';

const catalog = loadCatalog();
const groups = Object.keys(groupSlugs);
const total = catalog.length.toLocaleString('en-US');

// Inside a table cell a literal pipe has to be escaped, even in a code span.
const cell = (text) => text.replace(/(?<!\\)\|/g, '\\|');
const table = (badges) =>
  [
    '| Badge | Markdown |',
    '| :-- | :-- |',
    ...badges.map((b) => `| ${cell(toMarkdown(b))} | \`${cell(toMarkdown(b))}\` |`),
  ].join('\n');
const anchor = (name) => name.toLowerCase().replaceAll(' ', '-');

// A to Z pages
const letterOf = (b) => {
  const c = b.title.normalize('NFD').replace(/[^a-z0-9]/gi, '')[0]?.toUpperCase() ?? '0';
  return /[A-Z]/.test(c) ? c : '0-9';
};
const letters = Map.groupBy(catalog, letterOf);
const letterKeys = [...letters.keys()].sort();
const letterLinks = (prefix) => letterKeys.map((l) => `[${l}](${prefix}${l}.md)`).join(' ');

rmSync(new URL('badges', root), { recursive: true, force: true });
mkdirSync(new URL('badges', root));
for (const letter of letterKeys) {
  const badges = letters.get(letter);
  write(
    `badges/${letter}.md`,
    `# ${letter}\n\n${badges.length} badges. Back to the [README](../README.md) or jump to ${letterLinks('')}\n\n${table(badges)}\n`,
  );
}

// README
const sections = groups.map((name) => {
  const badges = catalog.filter((b) => b.group === name);
  return `## ${name}\n\n${table(badges)}\n\n[Back to the list](#pick-a-group)\n`;
});

write(
  'README.md',
  `# Markdown Badges

${['React', 'TypeScript', 'Python', 'Node.js', 'Docker', 'Supabase', 'Vercel', 'Figma']
  .map((t) => toMarkdown(catalog.find((b) => b.title === t)))
  .join(' ')}

${total} brand badges for your GitHub profile and project READMEs. Made by [Tanmay Sood](https://github.com/Tanmaysood1211), free for anyone to use.

**[Open the badge finder](${SITE})** to search by name or colour, choose a style, and copy one badge or a whole set.

## Use a badge

1. Find it in the [badge finder](${SITE}), or in the lists below.
2. Copy the Markdown.
3. Paste it into your README.

To make a badge clickable, wrap it in a link:

\`\`\`md
[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/your-name)
\`\`\`

To change the look, replace \`for-the-badge\` with \`flat\`, \`flat-square\`, \`plastic\` or \`social\`.

## Pick a group

${groups.map((g) => `- [${g}](#${anchor(g)})`).join('\n')}

Every badge, A to Z: ${letterLinks('badges/')}

${sections.join('\n')}
## Build it yourself

The lists and the finder are generated, so don't edit \`README.md\`, \`badges/\` or \`docs/badges.json\` by hand.

\`\`\`sh
npm install
npm test
npm run build
\`\`\`

| Path | What it does |
| :-- | :-- |
| \`data/groups.json\` | Which badges appear in which group |
| \`data/text-badges.json\` | Badges for brands with no icon available |
| \`scripts/badge.js\` | Turns a brand into a badge URL, Markdown or HTML |
| \`scripts/build.js\` | Writes the README, the A to Z pages and the finder's data |
| \`docs/\` | The badge finder website |

To add a badge, see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

Code and lists are under the [MIT License](LICENSE). Icon names and colours come from [Simple Icons](https://simpleicons.org) (CC0), and images are drawn by [Shields.io](https://shields.io). Brand names and logos belong to their owners, and a badge here doesn't mean a brand endorses you or this project.
`,
);

// Website data: [title, slug, hex, group index]
write(
  'docs/badges.json',
  JSON.stringify({
    groups,
    badges: catalog.map((b) => [b.title, b.slug ?? '', b.hex, groups.indexOf(b.group)]),
  }) + '\n',
);
copyFileSync(new URL('scripts/badge.js', root), new URL('docs/badge.js', root));

console.log(`${total} badges, ${groups.length} groups, ${letterKeys.length} A to Z pages`);
