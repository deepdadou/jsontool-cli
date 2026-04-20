'use strict';

const { readInput, output, error } = require('./utils');

/**
 * Validate JSON.
 * Usage: jsontool val [file]
 */
async function val(args) {
  const text = await readInput(args[0]);
  try {
    JSON.parse(text.trim());
    output('✓ Valid JSON');
  } catch (err) {
    error(`✗ Invalid JSON: ${err.message}`);
  }
}

module.exports = { val };
