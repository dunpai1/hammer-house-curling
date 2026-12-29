import {
  copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, realpathSync, rmSync, writeFileSync
} from 'node:fs';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648
};

function realDestination(path: string): string {
  if (existsSync(path)) return realpathSync(path);
  return join(realDestination(dirname(path)), basename(path));
}

function checkOutput(path: string) {
  if (path === dirname(path) || root === path || root.startsWith(path + sep)) {
    throw new Error('Refusing to clear the project or its parent directory');
  }
  for (const name of ['game', 'screenshots', 'vendor', 'tests', 'main.ts', 'package.json',
    'LICENSE', 'README.md', 'REPORT.md']) {
    const source = join(root, name);
    if (path === source || path.startsWith(source + sep)) {
      throw new Error('Output overlaps a project source: ' + name);
    }
  }
}

function copyTree(source: string, target: string) {
  mkdirSync(target, { recursive: true });
  for (const name of readdirSync(source).sort()) {
    const from = join(source, name);
    const to = join(target, name);
    const info = lstatSync(from);
    if (info.isDirectory()) copyTree(from, to);
    else if (info.isFile()) copyFileSync(from, to);
    else throw new Error('Expected a regular file or directory at ' + from);
  }
}

try {
  checkOutput(output);
  checkOutput(realDestination(output));
  // The grader mounts the output directory, so only remove its contents.
  mkdirSync(output, { recursive: true });
  for (const name of readdirSync(output)) {
    rmSync(join(output, name), { recursive: true, force: true });
  }
  for (const name of ['game', 'screenshots']) copyTree(join(root, name), join(output, name));
  const dossier = await buildDossier(output, caps);
  writeFileSync(join(output, 'dossier.json'), dossier);
} catch (error) {
  console.error('Cannot package Hammer House Curling into ' + output);
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
