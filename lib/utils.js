'use strict';

const fs = require('fs');
const { stdin, stdout, exit } = process;

// ---------------------------------------------------------------------------
// Read input: file path or stdin (pipe)
// ---------------------------------------------------------------------------
async function readInput(source) {
  if (source && source !== '-') {
    try {
      return fs.readFileSync(source, 'utf-8');
    } catch (err) {
      error(`Cannot read file: ${source} (${err.message})`);
    }
  }
  // Pipe / stdin
  return new Promise((resolve, reject) => {
    const chunks = [];
    stdin.setEncoding('utf-8');
    stdin.on('data', (c) => chunks.push(c));
    stdin.on('end', () => resolve(chunks.join('')));
    stdin.on('error', reject);
    // If stdin is a terminal (not piped), read nothing
    if (stdin.isTTY) {
      error('No input provided. Pass a file path or pipe JSON via stdin.');
    }
  });
}

// ---------------------------------------------------------------------------
// Parse JSON with helpful error messages
// ---------------------------------------------------------------------------
function parseJSON(text, label = 'JSON') {
  try {
    return JSON.parse(text.trim());
  } catch (err) {
    error(`Invalid ${label}: ${err.message}`);
  }
}

// ---------------------------------------------------------------------------
// Output helpers
// ---------------------------------------------------------------------------
function output(text) {
  stdout.write(text + '\n');
}

function error(msg, code = 1) {
  stderr.write(`Error: ${msg}\n`);
  exit(code);
}

// stdin for error messages (avoid stdout pollution)
const { stderr } = process;

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------
module.exports = { readInput, parseJSON, output, error, stderr };
