#!/usr/bin/env node
/* MasrMap — basemap validator (build/validate_basemap.js)
 *
 * Runs under Node with a mocked `window`, loads every data global that
 * basemap.js normalises, runs MASRBASEMAP.validate(), prints a summary and
 * writes build/basemap-report.json.
 *
 * Usage:  node build/validate_basemap.js [--write]
 *   --write   also write build/basemap-report.json (default: report only)
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const MASRMAP = path.join(ROOT, 'masrmap');
const BUILD = path.join(ROOT, 'build');

/* ---- mocked browser global ---------------------------------------- */
const window = {};
global.window = window;

/* ---- load data files ------------------------------------------------- */
const files = [
  'data.js',
  'places.js',
  'cities.js',
  'metro_geo.js',
  'roads.js'
];

for (const f of files) {
  const p = path.join(MASRMAP, f);
  if (!fs.existsSync(p)) {
    console.warn('  ! missing data file:', f);
    continue;
  }
  const code = fs.readFileSync(p, 'utf8');
  // data files assign to window.* — eval in this context
  // eslint-disable-next-line no-eval
  eval(code);
}

/* ---- load the adapter ------------------------------------------------ */
const basemapPath = path.join(MASRMAP, 'basemap.js');
if (!fs.existsSync(basemapPath)) {
  console.error('FATAL: masrmap/basemap.js not found');
  process.exit(1);
}
// basemap.js is an IIFE that attaches to window (or module.exports)
// eslint-disable-next-line no-eval
eval(fs.readFileSync(basemapPath, 'utf8'));

const BM = window.MASRBASEMAP;
if (!BM) {
  console.error('FATAL: window.MASRBASEMAP was not set by basemap.js');
  process.exit(1);
}

/* ---- run validation -------------------------------------------------- */
console.log('MasrMap basemap validator');
console.log('=========================');
console.log('viewport:', BM.viewport);
console.log('affine:', JSON.stringify(BM.affine));
console.log('');

const report = BM.validate();

/* ---- summary --------------------------------------------------------- */
console.log('Sources present:', JSON.stringify(report.sourcePresence));
console.log('');
console.log('Coordinate counts by source/kind:');
const countKeys = Object.keys(report.counts).sort();
for (const k of countKeys) {
  console.log('  ' + k.padEnd(34) + report.counts[k]);
}
console.log('  ' + 'TOTAL'.padEnd(34) + report.finite.total);
console.log('');

console.log('Finite check : ' + report.finite.ok + '/' + report.finite.total + ' ok' +
  (report.finite.bad.length ? '  (' + report.finite.bad.length + ' BAD)' : ''));
console.log('Bounds check : ' + report.bounds.ok + '/' + report.bounds.total + ' ok' +
  (report.bounds.outside.length ? '  (' + report.bounds.outside.length + ' OUTSIDE)' : ''));
console.log('Affine round-trip: ' + report.affineRoundTrip.samples + ' samples, max error ' +
  report.affineRoundTrip.maxError.toExponential(3));
console.log('');

if (report.issues.length) {
  console.log('ISSUES (' + report.issues.length + '):');
  for (const issue of report.issues) {
    console.log('  - ' + issue.type +
      (issue.count != null ? ' x' + issue.count : '') +
      (issue.source ? ' [' + issue.source + ']' : ''));
    if (issue.items) {
      for (const it of issue.items.slice(0, 5)) {
        console.log('      ' + JSON.stringify(it));
      }
    }
  }
} else {
  console.log('No issues. All checks passed.');
}
console.log('');
console.log('Overall:', report.ok ? 'PASS' : 'FAIL');

/* ---- optional report file -------------------------------------------- */
const wantWrite = process.argv.includes('--write');
const reportPath = path.join(BUILD, 'basemap-report.json');

if (wantWrite) {
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log('Report written to', path.relative(ROOT, reportPath));
} else {
  console.log('(re-run with --write to save ' + path.relative(ROOT, reportPath) + ')');
}

process.exit(report.ok ? 0 : 1);
