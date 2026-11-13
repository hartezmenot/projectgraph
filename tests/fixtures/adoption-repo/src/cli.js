#!/usr/bin/env node
// Fixture source for adoption tests. Never executed by ProjectGraph tests.
const store = require('./store');

const [cmd, ...args] = process.argv.slice(2);
switch (cmd) {
  case 'add':
    store.add(args.join(' '));
    break;
  case 'list':
    for (const n of store.all()) console.log(`${n.id}\t${n.text}`);
    break;
  case 'delete':
    // TODO: confirm before deleting
    store.remove(Number(args[0]));
    break;
  case 'search': // undocumented in README
    for (const n of store.all().filter((x) => x.text.includes(args.join(' ')))) console.log(`${n.id}\t${n.text}`);
    break;
  default:
    console.log('usage: notes add|list|delete');
}
