'use strict';

const { readInput, output, error } = require('./utils');

/**
 * CSV to JSON converter.
 * Usage: jsontool csv2json [file] [--delimiter D] [--header]
 *
 * Options:
 *   --delimiter, -d  Field delimiter (default: comma)
 *   --header         First row is header (default: true)
 *   --no-header      No header row; keys will be "col0", "col1", etc.
 */
async function csv2json(args) {
  // Parse options inline (no external deps)
  const opts = { _: [], delimiter: ',', header: true };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--delimiter' || a === '-d') { opts.delimiter = args[++i]; }
    else if (a === '--header') { opts.header = true; }
    else if (a === '--no-header') { opts.header = false; }
    else if (!a.startsWith('-')) { opts._.push(a); }
  }

  const text = await readInput(opts._[0]);
  const rows = parseCSV(text, opts.delimiter);

  if (rows.length === 0) {
    error('CSV file is empty');
  }

  let headers;
  let dataRows;

  if (opts.header) {
    headers = rows[0];
    dataRows = rows.slice(1);
  } else {
    headers = rows[0].map((_, i) => `col${i}`);
    dataRows = rows;
  }

  const result = dataRows.map((row) => {
    const obj = {};
    for (let i = 0; i < headers.length; i++) {
      let val = row[i] !== undefined ? row[i] : '';
      // Auto-convert numbers and booleans
      if (val !== '') {
        if (val === 'true') val = true;
        else if (val === 'false') val = false;
        else if (val === 'null') val = null;
        else if (!isNaN(Number(val)) && val.trim() !== '') val = Number(val);
      }
      obj[headers[i].trim()] = val;
    }
    return obj;
  });

  output(JSON.stringify(result, null, 2));
}

/**
 * Parse CSV text into array of rows (array of string arrays).
 * Handles quoted fields, newlines inside quotes, escaped quotes ("").
 */
function parseCSV(text, delimiter = ',') {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  let i = 0;

  while (i < text.length) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        // Escaped quote or end of quoted field
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        } else {
          inQuotes = false;
          i++;
          continue;
        }
      } else {
        field += ch;
        i++;
        continue;
      }
    }

    // Not in quotes
    if (ch === '"') {
      inQuotes = true;
      i++;
    } else if (ch === delimiter) {
      row.push(field);
      field = '';
      i++;
    } else if (ch === '\r') {
      // Skip \r, handle \n next
      i++;
    } else if (ch === '\n') {
      row.push(field);
      field = '';
      rows.push(row);
      row = [];
      i++;
    } else {
      field += ch;
      i++;
    }
  }

  // Last field / row
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  // Strip trailing empty row (common when file ends with newline)
  if (rows.length > 1 && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') {
    rows.pop();
  }

  return rows;
}

module.exports = { csv2json, parseCSV };
