import { readFileSync } from 'node:fs';
import { request, preview } from './preview.ts';
import { nearby } from './nearby.ts';

const [command, ...args] = process.argv.slice(2);
try {
  if (command === 'nearby') {
    console.log(await nearby(args));
  } else {
    const [file] = args;
    if (!file || !['request', 'preview'].includes(command)) {
      throw new Error('Usage: node src/link.mjs request|preview <inventory.json> or nearby <1|2> <action>');
    }
    const inventory = JSON.parse(readFileSync(file, 'utf8'));
    const output = command === 'request'
      ? request(inventory)
      : preview(inventory, JSON.parse(readFileSync(0, 'utf8')));
    console.log(JSON.stringify(output, null, 2));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
