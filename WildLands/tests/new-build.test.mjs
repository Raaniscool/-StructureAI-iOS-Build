import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

test('new Wild Lands app is a self-contained playable build', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /WILD LANDS/);
  assert.match(html, /function tile\(/);
  assert.match(html, /function craftPanel\(/);
  assert.match(html, /function mine\(/);
  assert.match(html, /localStorage/);
  assert.match(html, /data-key="jump"/);
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1, 'expected one bundled game script');
  assert.doesNotThrow(() => new vm.Script(scripts[0][1]), 'game script must parse');
});
