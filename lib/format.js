'use strict';

const { readInput, parseJSON, output, error } = require('./utils');

/**
 * Format (pretty-print) JSON.
 * Usage: jsontool fmt [file] [--indent N] [--sort]
 */
async function fmt(args) {
  const opts = parseOpts(args, { indent: 2, sort: false });
  const text = await readInput(opts._[0]);

  let obj;
  try {
    obj = JSON.parse(text.trim());
  } catch (err) {
    error(`Invalid JSON: ${err.message}`);
  }

  if (opts.sort) {
    obj = sortKeys(obj);
  }

  const indent = typeof opts.indent === 'number' ? opts.indent : 2;
  output(JSON.stringify(obj, null, indent));
}

/**
 * Recursively sort object keys
 */
function sortKeys(val) {
  if (Array.isArray(val)) return val.map(sortKeys);
  if (val !== null && typeof val === 'object') {
    return Object.keys(val)
      .sort()
      .reduce((acc, k) => {
        acc[k] = sortKeys(val[k]);
        return acc;
      }, {});
  }
  return val;
}

/**
 * Parse CLI flags from positional args
 * e.g. ['--indent', '4', '--sort', 'file.json'] => { indent: 4, sort: true, _: ['file.json'] }
 */
function parseOpts(args, defaults = {}) {
  const result = { ...defaults, _: [] };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('--no-')) {
      const key = a.slice(5).replace(/-./g, (m) => m[1].toUpperCase());
      result[key] = false;
    } else if (a.startsWith('--')) {
      const key = a.slice(2).replace(/-./g, (m) => m[1].toUpperCase());
      const next = args[i + 1];
      if (next !== undefined && !next.startsWith('--')) {
        const num = Number(next);
        result[key] = isNaN(num) ? (next === 'true' ? true : next === 'false' ? false : next) : num;
        i++;
      } else {
        result[key] = true;
      }
    } else if (a.startsWith('-') && a.length === 2) {
      // short flags: -s = sort, -i N = indent
      if (a === '-s') result.sort = true;
      else if (a === '-i' && args[i + 1]) { result.indent = Number(args[++i]); }
    } else {
      result._.push(a);
    }
  }
  return result;
}

module.exports = { fmt, parseOpts };
