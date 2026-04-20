'use strict';

const { readInput, parseJSON, output, error } = require('./utils');

/**
 * Deep diff two JSON objects/arrays.
 * Usage: jsontool diff <file|-> <file|-> [--color]
 *
 * Returns an array of changes: { path, type: 'added'|'removed'|'changed', value, oldValue }
 */
async function diff(args) {
  // Last arg might be --color
  const color = args.includes('--color') || args.includes('-c');
  const cleanArgs = args.filter((a) => !a.startsWith('-'));

  const fileA = cleanArgs[0];
  const fileB = cleanArgs[1];

  if (!fileA || !fileB) {
    error('Usage: jsontool diff <fileA> <fileB> [--color]');
  }

  const textA = await readInput(fileA);
  const textB = await readInput(fileB);

  const objA = parseJSON(textA, 'JSON (file A)');
  const objB = parseJSON(textB, 'JSON (file B)');

  const changes = compare(objA, objB, '$');

  if (changes.length === 0) {
    output('✓ JSON files are identical');
    return;
  }

  // Summary
  const summary = { added: 0, removed: 0, changed: 0 };
  for (const c of changes) summary[c.type]++;

  if (color) {
    for (const c of changes) {
      let line = `  ${c.path}  `;
      switch (c.type) {
        case 'added':
          line += `\x1b[32m+ ${JSON.stringify(c.value)}\x1b[0m`;
          break;
        case 'removed':
          line += `\x1b[31m- ${JSON.stringify(c.value)}\x1b[0m`;
          break;
        case 'changed':
          line += `\x1b[33m~ ${JSON.stringify(c.oldValue)} → ${JSON.stringify(c.value)}\x1b[0m`;
          break;
      }
      output(line);
    }
    output('');
    output(`  Summary: \x1b[32m+${summary.added} added\x1b[0m  \x1b[31m-${summary.removed} removed\x1b[0m  \x1b[33m~${summary.changed} changed\x1b[0m`);
  } else {
    for (const c of changes) {
      let line = `  ${c.path}  `;
      switch (c.type) {
        case 'added': line += `+ ${JSON.stringify(c.value)}`; break;
        case 'removed': line += `- ${JSON.stringify(c.value)}`; break;
        case 'changed': line += `~ ${JSON.stringify(c.oldValue)} -> ${JSON.stringify(c.value)}`; break;
      }
      output(line);
    }
    output('');
    output(`  Summary: +${summary.added} added  -${summary.removed} removed  ~${summary.changed} changed`);
  }
}

/**
 * Recursively compare two values
 */
function compare(a, b, path) {
  const changes = [];

  if (a === b) return changes;
  if (typeof a !== typeof b) {
    changes.push({ path, type: 'changed', oldValue: a, value: b });
    return changes;
  }

  if (a === null || b === null || typeof a !== 'object') {
    changes.push({ path, type: 'changed', oldValue: a, value: b });
    return changes;
  }

  if (Array.isArray(a) !== Array.isArray(b)) {
    changes.push({ path, type: 'changed', oldValue: a, value: b });
    return changes;
  }

  if (Array.isArray(a)) {
    const maxLen = Math.max(a.length, b.length);
    for (let i = 0; i < maxLen; i++) {
      const p = `${path}[${i}]`;
      if (i >= a.length) {
        changes.push({ path: p, type: 'added', value: b[i] });
      } else if (i >= b.length) {
        changes.push({ path: p, type: 'removed', value: a[i] });
      } else {
        changes.push(...compare(a[i], b[i], p));
      }
    }
  } else {
    const allKeys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const key of allKeys) {
      const p = `${path}.${key}`;
      if (!(key in a)) {
        changes.push({ path: p, type: 'added', value: b[key] });
      } else if (!(key in b)) {
        changes.push({ path: p, type: 'removed', value: a[key] });
      } else {
        changes.push(...compare(a[key], b[key], p));
      }
    }
  }

  return changes;
}

module.exports = { diff, compare };
