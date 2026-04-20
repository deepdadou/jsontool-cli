'use strict';

const { readInput, parseJSON, output, error } = require('./utils');

/**
 * JSONPath query (subset implementation).
 * Supports:
 *   $               root
 *   .key            child key
 *   [n]             array index
 *   [*]             all array elements
 *   ..key           recursive descent
 *   [start:end]     array slice
 *
 * Usage: jsontool jq <path> [file]
 */
async function jq(args) {
  const path = args[0];
  const file = args[1];

  if (!path) {
    error('Usage: jsontool jq <path> [file]\nExample: jsontool jq "$.store.book[*].author" data.json');
  }

  const text = await readInput(file);
  const obj = parseJSON(text);

  const result = query(obj, path);

  if (result === undefined) {
    error(`No match for path: ${path}`, 2);
  }

  const out = JSON.stringify(result, null, 2);
  output(out);
}

/**
 * Execute JSONPath query on an object
 */
function query(root, path) {
  // Remove wrapping quotes if user passed them
  if (path.startsWith('"') && path.endsWith('"')) path = path.slice(1, -1);
  if (!path.startsWith('$')) {
    error('JSONPath must start with $');
  }

  const tokens = tokenize(path.slice(1)); // skip '$'
  let current = [root];

  for (const token of tokens) {
    const next = [];
    for (const node of current) {
      const collected = applyToken(node, token);
      next.push(...collected);
    }
    current = next;
  }

  // Return single value if only one result
  if (current.length === 0) return undefined;
  if (current.length === 1) return current[0];
  return current;
}

/**
 * Tokenize a JSONPath (after $) into steps
 */
function tokenize(path) {
  const tokens = [];
  let i = 0;

  while (i < path.length) {
    // Recursive descent
    if (path[i] === '.' && path[i + 1] === '.') {
      i += 2;
      // Read the key that follows ..
      if (i < path.length && path[i] !== '.' && path[i] !== '[') {
        const key = readKey(path, i);
        tokens.push({ type: 'recurse', key });
        i += key.length;
      } else {
        tokens.push({ type: 'recurse', key: null });
      }
      continue;
    }
    // Child access
    if (path[i] === '.') {
      i++;
      const key = readKey(path, i);
      tokens.push({ type: 'child', key });
      i += key.length;
      continue;
    }
    // Bracket notation
    if (path[i] === '[') {
      const end = path.indexOf(']', i);
      if (end === -1) error('Unclosed bracket in JSONPath');
      const inner = path.slice(i + 1, end);
      tokens.push(parseBracket(inner));
      i = end + 1;
      continue;
    }
    // Skip whitespace
    if (path[i] === ' ') { i++; continue; }
    error(`Unexpected character in JSONPath at position ${i}: "${path[i]}"`);
  }

  return tokens;
}

function readKey(path, start) {
  let i = start;
  while (i < path.length && path[i] !== '.' && path[i] !== '[' && path[i] !== ' ') i++;
  return path.slice(start, i);
}

function parseBracket(inner) {
  const s = inner.trim();
  // Wildcard
  if (s === '*') return { type: 'wildcard' };
  // Slice [start:end]
  if (s.includes(':')) {
    const [a, b] = s.split(':').map((v) => (v.trim() === '' ? undefined : Number(v.trim())));
    return { type: 'slice', start: a, end: b };
  }
  // Index
  if (/^-?\d+$/.test(s)) return { type: 'index', index: Number(s) };
  // Key
  const key = s.replace(/^['"]|['"]$/g, '');
  return { type: 'child', key };
}

/**
 * Apply a single token to a node, returning array of results
 */
function applyToken(node, token) {
  switch (token.type) {
    case 'child': {
      if (node !== null && typeof node === 'object' && token.key in node) {
        return [node[token.key]];
      }
      return [];
    }
    case 'index': {
      if (Array.isArray(node) && token.index >= -node.length && token.index < node.length) {
        return [node[token.index]];
      }
      return [];
    }
    case 'wildcard': {
      if (Array.isArray(node)) return [...node];
      if (node !== null && typeof node === 'object') return Object.values(node);
      return [];
    }
    case 'slice': {
      if (!Array.isArray(node)) return [];
      const len = node.length;
      const start = token.start != null ? (token.start < 0 ? Math.max(0, len + token.start) : token.start) : 0;
      const end = token.end != null ? (token.end < 0 ? Math.max(0, len + token.end) : token.end) : len;
      return node.slice(start, end);
    }
    case 'recurse': {
      const results = [];
      function walk(n) {
        if (n !== null && typeof n === 'object') {
          for (const [k, v] of Object.entries(n)) {
            if (token.key === null || k === token.key) {
              results.push(v);
            }
            walk(v);
          }
        }
      }
      walk(node);
      return results;
    }
    default:
      return [];
  }
}

module.exports = { jq, query, tokenize, applyToken };
