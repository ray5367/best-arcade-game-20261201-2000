// MOTHKEEPER — the hand-in program (Node 22, standard library only).
//
// It copies this repository's game/ and screenshots/ into the output
// directory (/output in the grader, MAKEFUN_OUTPUT_DIR anywhere else) and
// writes /output/dossier.json with the kit's vendored buildDossier, so the
// judge reads exactly the game that was built. Run it locally with:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// The program runs twice in grading and both runs must write identical bytes,
// so it writes nothing time-dependent and never touches the network.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Walk a tree and collect every entry with its size, so the refusal report
// below can name the exact files a cap would reject.
function walkTree(dir, rel = '') {
  const found = [];
  for (const name of readdirSync(dir)) {
    const relPath = rel ? `${rel}/${name}` : name;
    const full = join(dir, relPath);
    const st = statSync(full);
    if (st.isDirectory()) {
      found.push({ relPath, bytes: 0, dir: true });
      found.push(...walkTree(full, relPath));
    } else {
      found.push({ relPath, bytes: st.size, dir: false });
    }
  }
  return found;
}

// Every reason buildDossier could refuse this entry, one line each: the
// game tree against its caps, index.html against its size cap, and each
// screenshot against its name, size and magic-byte rules.
function listRefusals(outDir) {
  const problems = [];
  const gameDir = join(outDir, 'game');
  if (!existsSync(gameDir)) {
    problems.push('game/ is missing from the output');
  } else {
    const entries = walkTree(gameDir);
    if (entries.length > CAPS.game_max_files) {
      problems.push(`game/ holds ${entries.length} files and directories (max ${CAPS.game_max_files})`);
    }
    const total = entries.filter((e) => !e.dir).reduce((sum, e) => sum + e.bytes, 0);
    if (total > CAPS.game_max_bytes) {
      problems.push(`game/ files total ${total} bytes (max ${CAPS.game_max_bytes})`);
    }
    for (const e of entries) {
      if (Buffer.byteLength(e.relPath) > CAPS.game_path_max_bytes) {
        problems.push(`game/${e.relPath} has a path over ${CAPS.game_path_max_bytes} bytes`);
      }
    }
    const index = entries.find((e) => e.relPath === 'index.html');
    if (!index) problems.push('game/index.html is missing');
    else if (index.bytes > 1048576) problems.push(`game/index.html is ${index.bytes} bytes (max 1048576)`);
  }
  const shotsDir = join(outDir, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing from the output');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) problems.push('screenshots/ holds no image');
    if (shots.length > CAPS.screenshots.max) {
      problems.push(`screenshots/ holds ${shots.length} files (max ${CAPS.screenshots.max})`);
    }
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`screenshots/${name} has a name the gate rejects`);
      }
      const full = join(shotsDir, name);
      if (statSync(full).size > CAPS.screenshots.max_bytes) {
        problems.push(`screenshots/${name} is over ${CAPS.screenshots.max_bytes} bytes`);
      }
      const head = readFileSync(full).subarray(0, 8);
      const isPng = head.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return problems;
}

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, CAPS));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const refusals = listRefusals(outputDir);
  const lines = ['main.ts: no dossier.json written: buildDossier refuses this entry.'];
  for (const r of refusals) lines.push(`  - ${r}`);
  if (refusals.length === 0) lines.push(`  - ${err.message}`);
  else lines.push(`  (buildDossier stopped at the first it met: ${err.message})`);
  console.error(lines.join('\n'));
  process.exitCode = 1;
}
