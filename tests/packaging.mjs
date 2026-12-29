import assert from 'node:assert/strict';
import {
  closeSync, cpSync, fstatSync, mkdirSync, mkdtempSync, openSync, readdirSync,
  readFileSync, rmSync, statSync, writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const temp = mkdtempSync(join(tmpdir(), 'hammer-packaging-'));
const bot = join(temp, 'bot');
const output = join(temp, 'output');

try {
  mkdirSync(bot);
  for (const name of ['main.ts', 'package.json', 'vendor', 'game']) {
    cpSync(join(root, name), join(bot, name), { recursive: true });
  }
  // The official builder needs a cover. Supply a 1x1 PNG only in this fixture.
  mkdirSync(join(bot, 'screenshots'));
  writeFileSync(join(bot, 'screenshots', 'cover.png'), Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64'
  ));
  mkdirSync(join(output, 'stale-dir'), { recursive: true });
  writeFileSync(join(output, 'stale.tmp'), 'old');
  writeFileSync(join(output, 'stale-dir', 'old.txt'), 'old');

  // Keep the original inode live even if a regression removes the directory.
  const fd = openSync(output, 'r');
  try {
    process.env.MAKEFUN_OUTPUT_DIR = output;
    await import(pathToFileURL(join(bot, 'main.ts')));
    assert.equal(process.exitCode ?? 0, 0);
    const before = fstatSync(fd);
    const after = statSync(output);
    assert.equal(after.dev, before.dev);
    assert.equal(after.ino, before.ino, 'output directory was replaced');
  } finally {
    closeSync(fd);
  }
  assert.deepEqual(readdirSync(output).sort(), ['dossier.json', 'game', 'screenshots']);
  console.log('ok - preserved output inode and removed stale file and directory');

  for (const dir of ['game', 'screenshots']) {
    const source = join(bot, dir);
    const target = join(output, dir);
    const entries = readdirSync(source, { recursive: true }).sort();
    assert.deepEqual(readdirSync(target, { recursive: true }).sort(), entries);
    for (const entry of entries) {
      if (statSync(join(source, entry)).isFile()) {
        assert.deepEqual(readFileSync(join(target, entry)), readFileSync(join(source, entry)));
      }
    }
  }
  const dossier = JSON.parse(readFileSync(join(output, 'dossier.json'), 'utf8'));
  assert.equal(dossier.cover, 0);
  assert.equal(dossier.images.length, 1);
  console.log('ok - copied game and screenshots byte-for-byte and wrote dossier.json');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
