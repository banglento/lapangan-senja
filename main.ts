// Lapangan Senja — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ into the output
// directory (MAKEFUN_OUTPUT_DIR outside the grader, /output inside it)
// and writes /output/dossier.json with the vendored make.fun library, so
// the gate can check the game and the judge can read its summary.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps for a game entry: the text budget shapes the
// dossier; the rest refuse an entry the scorer would refuse anyway.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function copyTree(src: string, dst: string, label: string): void {
  if (!existsSync(src)) fail(`${label}/ is missing next to main.ts`);
  cpSync(src, dst, { recursive: true });
}

function shotIsImage(name: string): boolean {
  return /\.(png|jpe?g)$/i.test(name);
}

function checkShots(out: string): string[] {
  const problems: string[] = [];
  const dir = join(out, 'screenshots');
  let names: string[] = [];
  try {
    names = readdirSync(dir)
      .filter((n) => !n.startsWith('.') && lstatSync(join(dir, n)).isFile())
      .sort();
  } catch {
    problems.push('screenshots/ cannot be read');
    return problems;
  }
  if (names.length < 3 || names.length > 4) {
    problems.push(`screenshots/ holds ${names.length} files (need 3 or 4)`);
  }
  for (const name of names) {
    const path = join(dir, name);
    const size = lstatSync(path).size;
    if (size > 262144) problems.push(`screenshots/${name} is ${size} bytes (max 262144)`);
    if (!shotIsImage(name)) problems.push(`screenshots/${name} is not a PNG or JPEG`);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`screenshots/${name} has an invalid name`);
    }
  }
  return problems;
}

function checkGameTree(out: string): string[] {
  const problems: string[] = [];
  const root = join(out, 'game');
  let entries = 0;
  let bytes = 0;
  const walk = (dir: string, rel: string): void => {
    let listing;
    try {
      listing = readdirSync(dir, { withFileTypes: true });
    } catch {
      problems.push(`game/${rel} cannot be read`);
      return;
    }
    for (const entry of listing) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries += 1;
      if (Buffer.byteLength(path) > 1000) problems.push(`game/${path} has a path over 1000 bytes`);
      const full = join(dir, entry.name);
      const st = lstatSync(full);
      if (st.isDirectory()) walk(full, path);
      else if (st.isFile()) bytes += st.size;
      else problems.push(`game/${path} is not a plain file`);
    }
  };
  if (!existsSync(root)) {
    problems.push('game/ is missing');
    return problems;
  }
  walk(root, '');
  if (entries > 993) problems.push(`game/ has ${entries} files and directories (max 993)`);
  if (bytes > 50331648) problems.push(`game/ files come to ${bytes} bytes (max 50331648)`);
  const index = join(root, 'index.html');
  if (!existsSync(index)) problems.push('game/index.html is missing');
  else if (lstatSync(index).size > INDEX_HTML_MAX_BYTES) {
    problems.push(`game/index.html is over ${INDEX_HTML_MAX_BYTES} bytes`);
  }
  return problems;
}

function main(): void {
  mkdirSync(outDir, { recursive: true });
  copyTree(join(repoRoot, 'game'), join(outDir, 'game'), 'game');
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  }

  // Local pre-checks, so a bad entry fails here with a readable reason
  // instead of silently in the grader.
  const problems = [...checkGameTree(outDir), ...checkShots(outDir)];
  if (problems.length > 0) {
    for (const p of problems) console.error(`main.ts: ${p}`);
    process.exit(1);
  }

  try {
    writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    console.error(
      `main.ts: dossier caps are text ${caps.text_max_bytes} bytes, ` +
        `at most ${DOSSIER_MAX_IMAGES} screenshots of at most ${DOSSIER_MAX_BYTES} bytes each`,
    );
    process.exit(1);
  }
  console.log(`main.ts: wrote ${outDir}/dossier.json`);
}

main();
