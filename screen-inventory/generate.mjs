#!/usr/bin/env node
/**
 * WIT Fitness screen-inventory manifest generator.
 *
 * Scans assets/<run>/ folders (each run is a dated capture, e.g. 2026-06-01),
 * merges the discovered PNGs with the human-authored metadata in
 * screens.meta.json, and writes manifest.js (window.WIT_FITNESS_MANIFEST = {...}).
 *
 * The page reads manifest.js via a <script> tag, so everything keeps working
 * from file:// with no server and no fetch/CORS issues.
 *
 * If ImageMagick (`magick compare`) is on PATH, the generator also records,
 * per screen, whether its latest run differs from the previous run and by how
 * much, powering the "Changed only" filter and the blink baseline.
 *
 * Usage:  node generate.mjs
 * A run folder is any assets/<dir> whose name looks like a date or version.
 */
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const ASSETS = join(ROOT, 'assets');
const RUN_RE = /^\d{4}-\d{2}-\d{2}([._-].+)?$|^v\d+/i; // 2026-06-01, 2026-06-01_pr123, v3 ...

// Chrome masked out before diffing: the status bar (clock/battery/wifi) and the
// iOS floating tab bar both re-render with run-specific pixels (the clock alone
// trips the threshold on an otherwise-identical screen, ~0.003 of the frame), so
// without masking nearly every recaptured screen reads as "changed". Values are in
// px on the 620-wide downscaled captures. Tuned so an unchanged screen diffs to 0.
const CROP_TOP_PX = 72;     // status bar
const CROP_BOTTOM_PX = 120; // home indicator + floating tab bar
// A screen counts as "changed in the latest batch" when more than this fraction of
// the masked frame differs from its own previous capture.
const CHANGE_THRESHOLD = 0.0005;
const TMP_CROP_A = join(tmpdir(), 'wit_si_crop_a.png');
const TMP_CROP_B = join(tmpdir(), 'wit_si_crop_b.png');

function listRuns() {
  if (!existsSync(ASSETS)) return [];
  return readdirSync(ASSETS)
    .filter((n) => RUN_RE.test(n) && statSync(join(ASSETS, n)).isDirectory())
    .sort(); // lexical sort works for ISO dates and zero-padded versions
}

function hasMagick() {
  try { execFileSync('magick', ['-version'], { stdio: 'ignore' }); return true; }
  catch { return false; }
}

/** Crop the status bar + tab bar off a PNG into `dest`; returns true on success. */
function maskChrome(src, dest) {
  try {
    execFileSync(
      'magick',
      [src, '-gravity', 'North', '-chop', `0x${CROP_TOP_PX}`,
        '-gravity', 'South', '-chop', `0x${CROP_BOTTOM_PX}`, dest],
      { stdio: 'ignore' }
    );
    return true;
  } catch { return false; }
}

/**
 * Pixel delta between two PNGs as a fraction 0..1, or null if it can't run.
 * Both images are chrome-masked first so the run-varying clock / tab bar don't
 * count (see CROP_* constants), leaving only genuine content changes.
 */
function diffRatio(a, b) {
  if (!maskChrome(a, TMP_CROP_A) || !maskChrome(b, TMP_CROP_B)) return null;
  try {
    // -metric AE with a small fuzz ignores codec noise; returns changed-pixel count on stderr.
    const out = execFileSync(
      'magick',
      ['compare', '-metric', 'AE', '-fuzz', '2%', TMP_CROP_A, TMP_CROP_B, 'null:'],
      { stdio: ['ignore', 'ignore', 'pipe'] }
    );
    return parseChanged(out);
  } catch (e) {
    // `compare` exits non-zero when images differ; the metric is still on stderr.
    const s = e.stderr ? e.stderr.toString() : '';
    const n = parseChanged(s);
    if (n !== null) return n;
    return null; // size mismatch or magick error
  }
  function parseChanged(buf) {
    const m = String(buf).trim().match(/^([\d.eE+]+)/);
    if (!m) return null;
    const changed = Number(m[1]);
    if (!Number.isFinite(changed)) return null;
    try {
      const dims = execFileSync('magick', ['identify', '-format', '%w %h', TMP_CROP_A], { stdio: ['ignore', 'pipe', 'ignore'] })
        .toString().trim().split(/\s+/).map(Number);
      const total = dims[0] * dims[1];
      return total > 0 ? changed / total : null;
    } catch { return null; }
  }
}

function main() {
  const meta = JSON.parse(readFileSync(join(ROOT, 'screens.meta.json'), 'utf8'));
  const runs = listRuns();
  if (runs.length === 0) {
    console.error('No capture-run folders found under assets/ (expected e.g. assets/2026-06-01/).');
    process.exit(1);
  }
  const magick = hasMagick();
  const latest = runs[runs.length - 1];
  const prev = runs.length > 1 ? runs[runs.length - 2] : null;

  let withFiles = 0, missing = 0, changedCount = 0;
  const screens = meta.screens.map((s) => {
    const versions = {};
    for (const run of runs) {
      const rel = `assets/${run}/${s.id}.png`;
      if (existsSync(join(ROOT, rel))) versions[run] = rel;
    }
    const runList = Object.keys(versions);
    if (runList.length) withFiles++; else { missing++; console.warn(`  ! no file for screen: ${s.id}`); }

    let changedFromPrev = null, changeRatio = null;
    if (magick && versions[latest]) {
      // Diff against this screen's OWN previous capture, which may be older than the
      // global previous run when a targeted run recaptured only a subset. A screen not
      // recaptured in `latest` (no versions[latest]) is carried forward unchanged and is
      // never flagged, so "changed" means "updated in the latest batch", not "ever changed".
      const latestIdx = runs.indexOf(latest);
      let baselineRel = null;
      for (let i = latestIdx - 1; i >= 0; i--) {
        if (versions[runs[i]]) { baselineRel = versions[runs[i]]; break; }
      }
      if (baselineRel) {
        const r = diffRatio(join(ROOT, baselineRel), join(ROOT, versions[latest]));
        if (r !== null) { changeRatio = Number(r.toFixed(5)); changedFromPrev = r > CHANGE_THRESHOLD; if (changedFromPrev) changedCount++; }
      }
    }
    return { ...s, versions, changedFromPrev, changeRatio };
  });

  const manifest = {
    app: meta.app,
    device: meta.device,
    capture: meta.capture,
    driver: meta.driver,
    notCaptured: meta.notCaptured || [],
    familyOrder: meta.familyOrder || [],
    familyLabels: meta.familyLabels || {},
    flows: meta.flows,
    runs,                 // every capture run, oldest -> newest
    latestRun: latest,
    previousRun: prev,
    diffAvailable: magick && !!prev,
    screens,
  };

  const out = '/* AUTO-GENERATED by generate.mjs, do not edit by hand. */\n' +
    'window.WIT_FITNESS_MANIFEST = ' + JSON.stringify(manifest, null, 2) + ';\n';
  writeFileSync(join(ROOT, 'manifest.js'), out);

  console.log(`manifest.js written.`);
  console.log(`  runs:     ${runs.join(', ')}`);
  console.log(`  screens:  ${withFiles} with files${missing ? `, ${missing} missing` : ''}`);
  console.log(`  diffing:  ${magick ? (prev ? `on (vs ${prev}; ${changedCount} changed)` : 'on (no previous run yet)') : 'off (ImageMagick not found)'}`);
}

main();
