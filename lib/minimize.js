'use strict';

const { readInput, parseJSON, output, error } = require('./utils');

/**
 * Minify JSON (remove whitespace).
 * Usage: jsontool min [file]
 */
async function min(args) {
  const text = await readInput(args[0]);
  let obj;
  try {
    obj = JSON.parse(text.trim());
  } catch (err) {
    error(`Invalid JSON: ${err.message}`);
  }
  output(JSON.stringify(obj));
}

module.exports = { min };
