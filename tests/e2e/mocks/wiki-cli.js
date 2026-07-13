#!/usr/bin/env node
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target2) => (target2 = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target2, "default", { value: mod, enumerable: true }) : target2,
  mod
));

// tests/e2e/mocks/wiki-cli.ts
var import_fs = __toESM(require("fs"));
var import_os = __toESM(require("os"));
var import_path = __toESM(require("path"));
var args = process.argv.slice(2);
var command = args[0];
var target = args[1];
function getBehavior() {
  try {
    const filePath = import_path.default.join(import_os.default.tmpdir(), "mock-behavior.json");
    if (import_fs.default.existsSync(filePath)) {
      const data = JSON.parse(import_fs.default.readFileSync(filePath, "utf8"));
      return data.wiki || "";
    }
  } catch (e) {
  }
  return process.env.WIKI_MOCK_BEHAVIOR || "";
}
var behavior = getBehavior();
var wikiDir = process.env.WIKI_TEMP_DIR || "./wiki";
if (behavior === "timeout") {
  setTimeout(() => {
  }, 1e6);
} else {
  if (behavior === "permissions_error") {
    console.error("Error: EACCES: permission denied, write");
    process.exit(1);
  } else if (behavior === "fail") {
    console.error("Error: Simulated distill failure");
    process.exit(1);
  }
  if (!command) {
    console.error("Error: command required (save, scaffold)");
    process.exit(1);
  }
  if (command === "save") {
    if (!target) {
      console.error("Error: target required for save");
      process.exit(1);
    }
    const sourcesDir = import_path.default.join(wikiDir, "sources");
    import_fs.default.mkdirSync(sourcesDir, { recursive: true });
    const fileName = target.replace(/[^a-zA-Z0-9]/g, "_") + ".md";
    const filePath = import_path.default.join(sourcesDir, fileName);
    let content = "";
    if (behavior === "invalid_markdown") {
      const sourcesDir2 = import_path.default.join(wikiDir, "sources");
      import_fs.default.mkdirSync(sourcesDir2, { recursive: true });
      const fileName2 = target.replace(/[^a-zA-Z0-9]/g, "_") + ".md";
      const filePath2 = import_path.default.join(sourcesDir2, fileName2);
      import_fs.default.writeFileSync(filePath2, "INVALID_NO_MARKDOWN_CORRUPT_DATA\0");
      console.log("INVALID_NO_MARKDOWN_CORRUPT_DATA");
      process.exit(0);
    } else if (behavior === "corrupt_markdown_file") {
      content = "INVALID_NO_MARKDOWN_CORRUPT_DATA\0";
    } else {
      content = `# Saved Wiki Page

Source: ${target}

This is a mock distilled wiki page content.`;
    }
    import_fs.default.writeFileSync(filePath, content);
    console.log(JSON.stringify({
      status: "success",
      file: filePath,
      message: `Saved ${target} to ${filePath}`
    }));
    process.exit(0);
  } else if (command === "scaffold") {
    const conceptsDir = import_path.default.join(wikiDir, "concepts");
    import_fs.default.mkdirSync(conceptsDir, { recursive: true });
    const filePath = import_path.default.join(conceptsDir, "index.md");
    const content = `# Wiki Index

- [Mock Concepts](concepts/mock_save.md)`;
    import_fs.default.writeFileSync(filePath, content);
    console.log(JSON.stringify({
      status: "success",
      file: filePath,
      message: `Scaffolded wiki index at ${filePath}`
    }));
    process.exit(0);
  } else {
    console.error(`Unknown command: ${command}`);
    process.exit(1);
  }
}
