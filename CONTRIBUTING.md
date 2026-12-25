# Contributing

## Put an existing badge in a group

Every icon in Simple Icons already has a badge. To list one in the README, add its slug to the right group in `data/groups.json`.

## Add a badge that has no icon

Add an entry to `data/text-badges.json` with the brand's name, its hex colour in capitals, and a group from `data/groups.json`.

## Before you open a pull request

```sh
npm install
npm test
npm run build
```

Commit the generated files with your change. The same checks run on every pull request.
