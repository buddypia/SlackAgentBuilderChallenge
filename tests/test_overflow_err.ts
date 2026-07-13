import { runWikiCli } from '../src/wiki/cli';
import fs from 'fs';
import path from 'path';

const OVERFLOW_CLI_PATH = path.resolve(__dirname, 'temp_overflow_cli.ts');

const overflowScript = `
  console.log('A'.repeat(3 * 1024 * 1024)); // 3MB output
`;
fs.writeFileSync(OVERFLOW_CLI_PATH, overflowScript, 'utf8');
process.env.WIKI_CLI_PATH = OVERFLOW_CLI_PATH;

runWikiCli('save', 'http://example.com')
  .then((res) => {
    console.log('Success:', res);
  })
  .catch((err) => {
    console.log('CATCHED ERROR:');
    console.log('Message:', JSON.stringify(err.message));
    console.log('Code:', err.code);
    console.log('Signal:', err.signal);
    fs.unlinkSync(OVERFLOW_CLI_PATH);
  });
