'use strict';

// lib/index.js — Public API (also usable as a library)

module.exports = {
  format: require('./format'),
  minimize: require('./minimize'),
  validate: require('./validate'),
  jq: require('./jq'),
  diff: require('./diff'),
  csv2json: require('./csv2json'),
  json2csv: require('./json2csv'),
  utils: require('./utils'),
};
