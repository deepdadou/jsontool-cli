#!/usr/bin/env node
'use strict';

const { exit } = process;

const VERSION = '1.0.0';

// ---------------------------------------------------------------------------
// Usage
// ---------------------------------------------------------------------------
function usage() {
  const help = `
jsontool v${VERSION} — Powerful JSON processing CLI

USAGE:
  jsontool <command> [options] [file]

COMMANDS:
  fmt       Format / pretty-print JSON
  min       Minify / compress JSON
  val       Validate JSON syntax
  jq        Query JSON with JSONPath
  diff      Compare two JSON files
  csv2json  Convert CSV to JSON
  json2csv  Convert JSON array to CSV

OPTIONS:
  -h, --help     Show help for a command
  -v, --version  Show version

EXAMPLES:
  jsontool fmt data.json                    # Format file
  echo '{"a":1}' | jsontool fmt             # Format from pipe
  jsontool fmt data.json --indent 4         # Custom indent
  jsontool fmt data.json --sort             # Sort keys
  jsontool min data.json                    # Minify
  jsontool val data.json                    # Validate
  jsontool jq "$.users[*].name" data.json   # JSONPath query
  jsontool jq "$.items[0:3]" data.json      # Array slice
  jsontool jq "$..email" data.json          # Recursive descent
  jsontool diff a.json b.json               # Compare files
  jsontool diff a.json b.json --color       # Colored diff
  jsontool csv2json data.csv                # CSV → JSON
  jsontool csv2json data.csv -d ";"         # Custom delimiter
  jsontool json2csv data.json               # JSON → CSV

NOTES:
  - Pass "-" or no file to read from stdin (pipe)
  - Use "jsontool <command> --help" for command-specific options
`.trim();
  console.log(help);
}

// ---------------------------------------------------------------------------
// Command routing
// ---------------------------------------------------------------------------
async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === '-h' || args[0] === '--help') {
    usage();
    exit(0);
  }

  if (args[0] === '-v' || args[0] === '--version') {
    console.log(`jsontool v${VERSION}`);
    exit(0);
  }

  const cmd = args[0];
  const cmdArgs = args.slice(1);

  let command;
  try {
    switch (cmd) {
      case 'fmt':
      case 'format':
      case 'pretty': {
        const { fmt } = require('../lib/format');
        command = () => fmt(cmdArgs);
        break;
      }
      case 'min':
      case 'minify':
      case 'compress': {
        const { min } = require('../lib/minimize');
        command = () => min(cmdArgs);
        break;
      }
      case 'val':
      case 'validate':
      case 'check': {
        const { val } = require('../lib/validate');
        command = () => val(cmdArgs);
        break;
      }
      case 'jq':
      case 'query': {
        const { jq } = require('../lib/jq');
        command = () => jq(cmdArgs);
        break;
      }
      case 'diff':
      case 'compare': {
        const { diff } = require('../lib/diff');
        command = () => diff(cmdArgs);
        break;
      }
      case 'csv2json':
      case 'csv-to-json': {
        const { csv2json } = require('../lib/csv2json');
        command = () => csv2json(cmdArgs);
        break;
      }
      case 'json2csv':
      case 'json-to-csv': {
        const { json2csv } = require('../lib/json2csv');
        command = () => json2csv(cmdArgs);
        break;
      }
      default:
        console.error(`Unknown command: ${cmd}`);
        console.error('Run "jsontool --help" for usage.');
        exit(1);
    }

    await command();
  } catch (err) {
    console.error(`Error: ${err.message}`);
    exit(1);
  }
}

main();
