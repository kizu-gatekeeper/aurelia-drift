// Aurelia Drift — entrypoint for the make.fun space-exploration bounty.
//
// The game itself: you leave Port Meridian in a patched-up survey ship and
// chart nine named worlds scattered across the Aurelia sector. Each world
// can be scanned from orbit and then mined on the surface for five
// resources — ferrite, cryolite, xenium, biomass and voidsalt — while
// three survival gauges (fuel for every jump, oxygen for every surface
// walk, and hull integrity against storms and rough landings) tick down
// and force hard choices about when to push on and when to limp home.
// Ruins on several worlds hide alien artifacts; hauling them, and the
// resources you mine, back to Port Meridian fulfils station contracts,
// pays for drive, tank, plating and scanner upgrades, moves you up the
// pilot ranks from Drifter to Void Cartographer, and is kept between
// visits in a persistent save. The playable files live as static assets
// in game/ (plain HTML, CSS and JavaScript, no build step) and the
// renders that present the entry live in screenshots/.
//
// What this program does: it stages game/ (and screenshots/, when the
// folder is present) into the output directory and asks the vendored
// make.fun library to build the dossier for that staged copy, writing
// the result to dossier.json beside the staged folders.
//
// Run it locally with the little static server instead of opening the
// files from disk:
//
//   node serve.ts
//
// and set MAKEFUN_OUTPUT_DIR to a scratch folder when you want the
// staged output somewhere other than the default /output:
//
//   MAKEFUN_OUTPUT_DIR=/tmp/aurelia-out node main.ts

import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
} from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

// ---------------------------------------------------------------------------
// Configuration for this entry
// ---------------------------------------------------------------------------

const entryDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// ---------------------------------------------------------------------------
// Staging: copy the playable game and its screenshots into the output dir
// ---------------------------------------------------------------------------

function stageIntoOutput(): void {
  mkdirSync(outputDir, { recursive: true });

  const gameSource = join(entryDir, 'game');
  cpSync(gameSource, join(outputDir, 'game'), { recursive: true });

  const shotsSource = join(entryDir, 'screenshots');
  if (existsSync(shotsSource)) {
    cpSync(shotsSource, join(outputDir, 'screenshots'), { recursive: true });
  }
}

// ---------------------------------------------------------------------------
// Refusal report: when buildDossier says no, walk the staged tree ourselves
// and enumerate every problem we can find, not just the first one hit.
// ---------------------------------------------------------------------------

const utf8Length = (value: string): number => Buffer.byteLength(value, 'utf8');

const PNG_SIGNATURE: readonly number[] = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_SIGNATURE: readonly number[] = [0xff, 0xd8, 0xff];
const SHOT_NAME_RULE = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

interface WalkedEntry {
  /** POSIX-style path relative to the walked root. */
  rel: string;
  /** Absolute filesystem path. */
  abs: string;
  isDirectory: boolean;
  isFile: boolean;
  bytes: number;
}

/** Recursively list everything under root; a missing root yields an empty list. */
function walkTree(root: string): WalkedEntry[] {
  const found: WalkedEntry[] = [];
  if (!existsSync(root)) return found;

  const pending: string[] = [''];
  while (pending.length > 0) {
    const relDir = pending.pop() as string;
    const absDir = relDir === '' ? root : join(root, relDir);
    let names: string[];
    try {
      names = readdirSync(absDir);
    } catch {
      continue;
    }
    names.sort();
    for (const name of names) {
      const rel = relDir === '' ? name : `${relDir}/${name}`;
      const abs = join(root, rel);
      let stat;
      try {
        stat = lstatSync(abs);
      } catch {
        found.push({ rel, abs, isDirectory: false, isFile: false, bytes: 0 });
        continue;
      }
      const isDirectory = stat.isDirectory();
      found.push({
        rel,
        abs,
        isDirectory,
        isFile: stat.isFile(),
        bytes: stat.isFile() ? stat.size : 0,
      });
      if (isDirectory) pending.push(rel);
    }
  }
  return found;
}

function startsWithBytes(bytes: Uint8Array, signature: readonly number[]): boolean {
  if (bytes.length < signature.length) return false;
  return signature.every((expected, index) => bytes[index] === expected);
}

/** Count walked entries grouped by their first path segment, in name order. */
function countByTopLevel(entries: readonly WalkedEntry[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    const top = entry.rel.split('/')[0] ?? entry.rel;
    counts.set(top, (counts.get(top) ?? 0) + 1);
  }
  return new Map([...counts.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)));
}

function describeGameProblems(lines: string[]): void {
  const gameRoot = join(outputDir, 'game');
  if (!existsSync(gameRoot) || !lstatSync(gameRoot).isDirectory()) {
    lines.push('- game/: missing or not a directory in the output.');
    return;
  }

  const entries = walkTree(gameRoot);
  const limitFiles = caps.game_max_files ?? 0;

  if (entries.length > limitFiles) {
    lines.push(
      `- game/: ${entries.length} entries exceeds game_max_files (${limitFiles}).`,
    );
    const breakdown = [...countByTopLevel(entries).entries()]
      .map(([top, count]) => `${top}: ${count}`)
      .join(', ');
    lines.push(`  entries by top-level entry: ${breakdown}`);
  }

  const filesOnly = entries.filter((entry) => entry.isFile);
  const totalBytes = filesOnly.reduce((sum, entry) => sum + entry.bytes, 0);
  const limitBytes = caps.game_max_bytes ?? 0;
  if (totalBytes > limitBytes) {
    lines.push(
      `- game/: ${totalBytes} total bytes exceeds game_max_bytes (${limitBytes}).`,
    );
    const largest = [...filesOnly]
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 10)
      .map((entry) => `game/${entry.rel} (${entry.bytes} bytes)`)
      .join(', ');
    lines.push(`  largest files: ${largest}`);
  }

  const pathLimit = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
  for (const entry of entries) {
    const pathBytes = utf8Length(entry.rel);
    if (pathBytes > pathLimit) {
      lines.push(
        `- game/${entry.rel}: path is ${pathBytes} bytes, over game_path_max_bytes (${pathLimit}).`,
      );
    }
    if (!entry.isFile && !entry.isDirectory) {
      lines.push(`- game/${entry.rel}: not a regular file or directory.`);
    }
  }

  // The entry page gets its own checks: presence, kind, and size.
  const indexAbs = join(gameRoot, 'index.html');
  if (!existsSync(indexAbs)) {
    lines.push('- game/index.html: missing (every game needs its page at the root).');
  } else {
    const indexStat = lstatSync(indexAbs);
    if (!indexStat.isFile()) {
      lines.push('- game/index.html: present but not a regular file.');
    } else if (indexStat.size > INDEX_HTML_MAX_BYTES) {
      lines.push(
        `- game/index.html: ${indexStat.size} bytes, over the ${INDEX_HTML_MAX_BYTES}-byte page limit.`,
      );
    }
  }
}

function describeScreenshotProblems(lines: string[]): void {
  const shotsRoot = join(outputDir, 'screenshots');
  const shotCaps = caps.screenshots ?? { max: DOSSIER_MAX_IMAGES, max_bytes: DOSSIER_MAX_BYTES };

  if (!existsSync(shotsRoot)) {
    lines.push('- screenshots/: missing in the output.');
    return;
  }

  const entries = walkTree(shotsRoot);
  // Dossier images are the visible files; dot-names are skipped by the library.
  const visible = entries.filter((entry) => {
    const base = entry.rel.split('/').pop() ?? entry.rel;
    return !base.startsWith('.');
  });
  const imageFiles = visible.filter((entry) => entry.isFile);

  if (imageFiles.length > shotCaps.max) {
    lines.push(
      `- screenshots/: ${imageFiles.length} images exceeds screenshots.max (${shotCaps.max}).`,
    );
  }
  if (imageFiles.length === 0) {
    lines.push('- screenshots/: holds no image files.');
  }

  for (const entry of visible) {
    const base = entry.rel.split('/').pop() ?? entry.rel;
    if (!SHOT_NAME_RULE.test(base)) {
      lines.push(`- screenshots/${entry.rel}: filename is not an allowed dossier image name.`);
    }
    if (!entry.isFile) continue;

    if (entry.bytes > shotCaps.max_bytes) {
      lines.push(
        `- screenshots/${entry.rel}: ${entry.bytes} bytes, over screenshots.max_bytes (${shotCaps.max_bytes}).`,
      );
    }

    let head: Uint8Array;
    try {
      head = readFileSync(entry.abs).subarray(0, 8);
    } catch (err) {
      lines.push(
        `- screenshots/${entry.rel}: cannot be read (${(err as Error).message}).`,
      );
      continue;
    }
    if (!startsWithBytes(head, PNG_SIGNATURE) && !startsWithBytes(head, JPEG_SIGNATURE)) {
      lines.push(
        `- screenshots/${entry.rel}: first bytes are neither the PNG nor the JPEG signature.`,
      );
    }
  }
}

function printRefusalReport(cause: DossierError): void {
  const lines: string[] = [
    'Aurelia Drift: dossier refused; no dossier.json was written.',
    `Library said: ${cause.message}`,
  ];
  if (cause.limit !== null) {
    lines.push(`Refused on cap: ${cause.limit}`);
  }
  lines.push('Full audit of the staged output follows:');
  describeGameProblems(lines);
  describeScreenshotProblems(lines);
  lines.push(
    `Reference ceilings: dossier ${DOSSIER_MAX_BYTES} bytes / ${DOSSIER_MAX_IMAGES} images; ` +
      `index.html ${INDEX_HTML_MAX_BYTES} bytes; game path ${caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES} bytes.`,
  );
  console.error(lines.join('\n'));
}

// ---------------------------------------------------------------------------
// Main flow
// ---------------------------------------------------------------------------

stageIntoOutput();

try {
  const dossierBytes = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
} catch (err) {
  if (err instanceof DossierError) {
    printRefusalReport(err);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
