#!/usr/bin/env node
import fs from 'fs';
import os from 'os';
import path from 'path';

const args = process.argv.slice(2);
const command = args[0];
const target = args[1];

function getBehavior(): string {
  try {
    const filePath = path.join(os.tmpdir(), 'mock-behavior.json');
    if (fs.existsSync(filePath)) {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      return data.wiki || '';
    }
  } catch (e) {}
  return process.env.WIKI_MOCK_BEHAVIOR || '';
}

const behavior = getBehavior();
const wikiDir = process.env.WIKI_TEMP_DIR || './wiki';

if (behavior === 'timeout') {
  // Hang indefinitely to test CLI timeouts
  setTimeout(() => {}, 1000000);
} else {
  if (behavior === 'permissions_error') {
    console.error("Error: EACCES: permission denied, write");
    process.exit(1);
  } else if (behavior === 'fail') {
    console.error("Error: Simulated distill failure");
    process.exit(1);
  }

  if (!command) {
    console.error("Error: command required (save, scaffold)");
    process.exit(1);
  }

  if (command === 'save') {
    if (!target) {
      console.error("Error: target required for save");
      process.exit(1);
    }
    
    const sourcesDir = path.join(wikiDir, 'sources');
    fs.mkdirSync(sourcesDir, { recursive: true });

    let safeName = target.replace(/[^a-zA-Z0-9]/g, '_');
    if (safeName.length > 200) {
      safeName = safeName.substring(0, 200);
    }
    const fileName = safeName + '.md';
    const filePath = path.join(sourcesDir, fileName);

    let content = '';
    if (behavior === 'invalid_markdown') {
      const sourcesDir = path.join(wikiDir, 'sources');
      fs.mkdirSync(sourcesDir, { recursive: true });
      const fileName = target.replace(/[^a-zA-Z0-9]/g, '_') + '.md';
      const filePath = path.join(sourcesDir, fileName);
      fs.writeFileSync(filePath, 'INVALID_NO_MARKDOWN_CORRUPT_DATA\x00\x01\x02');
      console.log('INVALID_NO_MARKDOWN_CORRUPT_DATA');
      process.exit(0);
    } else if (behavior === 'corrupt_markdown_file') {
      content = 'INVALID_NO_MARKDOWN_CORRUPT_DATA\x00\x01\x02';
    } else {
      content = `# Saved Wiki Page\n\nSource: ${target}\n\nThis is a mock distilled wiki page content.`;
    }

    fs.writeFileSync(filePath, content);
    
    const output = JSON.stringify({
      status: "success",
      file: filePath,
      message: `Saved ${target} to ${filePath}`
    }) + '\n';
    if (!process.stdout.write(output)) {
      process.stdout.once('drain', () => process.exit(0));
    } else {
      process.exit(0);
    }
  } else if (command === 'scaffold') {
    const conceptsDir = path.join(wikiDir, 'concepts');
    fs.mkdirSync(conceptsDir, { recursive: true });

    const filePath = path.join(conceptsDir, 'index.md');
    const content = `# Wiki Index\n\n- [Mock Concepts](concepts/mock_save.md)`;
    fs.writeFileSync(filePath, content);

    const output = JSON.stringify({
      status: "success",
      file: filePath,
      message: `Scaffolded wiki index at ${filePath}`
    }) + '\n';
    if (!process.stdout.write(output)) {
      process.stdout.once('drain', () => process.exit(0));
    } else {
      process.exit(0);
    }
  } else {
    console.error(`Unknown command: ${command}`);
    process.exit(1);
  }
}
