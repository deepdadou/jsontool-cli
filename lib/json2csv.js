'use strict';

const { readInput, parseJSON, output, error } = require('./utils');

/**
 * JSON to CSV converter.
 * Usage: jsontool json2csv [file] [--delimiter D] [--header] [--no-header]
 *
 * The JSON input must be an array of objects.
 * Keys are detected from the first object (or merged from all objects).
 *
 * Options:
 *   --delimiter, -d  Field delimiter (default: comma)
 *   --header         Include header row (default: true)
 *   --no-header      Skip header row
 */
async function json2csv(args) {
  const opts = { _: [], delimiter: ',', header: true };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--delimiter' || a === '-d') { opts.delimiter = args[++i]; }
    else if (a === '--header') { opts.header = true; }
    else if (a === '--no-header') { opts.header = false; }
    else if (!a.startsWith('-')) { opts._.push(a); }
  }

  const text = await readInput(opts._[0]);
  const data = parseJSON(text);

  if (!Array.isArray(data)) {
    error('JSON input must be an array of objects for CSV conversion');
  }

  if (data.length === 0) {
    output('');
    return;
  }

  // Collect all keys preserving order (first occurrence wins)
  const keySet = new Set();
  const keys = [];
  for (const item of data) {
    if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
      for (const k of Object.keys(item)) {
        if (!keySet.has(k)) {
          keySet.add(k);
          keys.push(k);
        }
      }
    }
  }

  const lines = [];

  // Header
  if (opts.header) {
    lines.push(keys.map(escapeCSV).join(opts.delimiter));
  }

  // Data rows
  for (const item of data) {
    const row = keys.map((k) => {
      let val = item && typeof item === 'object' && !Array.isArray(item) ? item[k] : undefined;
      if (val === undefined || val === null) val = '';
      if (typeof val === 'object') val = JSON.stringify(val);
      return escapeCSV(String(val));
    });
    lines.push(row.join(opts.delimiter));
  }

  output(lines.join('\n'));
}

/**
 * Escape a CSV field: wrap in quotes if it contains delimiter, quotes, or newlines
 */
function escapeCSV(value) {
  if (value.includes('"') || value.includes(',') || value.includes('\n') || value.includes('\r')) {
    return '"' + value.replace(/"/g, '""') + '"';
  }
  return value;
}

module.exports = { json2csv, escapeCSV };
