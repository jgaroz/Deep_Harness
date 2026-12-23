/* The page: plain files in the right order, nothing to install, nothing sent anywhere. */
const { test } = require('node:test'),
  assert = require('node:assert/strict'),
  vm = require('node:vm'),
  { read, files } = require('./helpers');

const page = read('index.html'),
  scripts = files('js');

test('index.html loads every script of js/, each after the ones it needs', () => {
  const loaded = [...page.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
  assert.deepEqual(
    [...loaded].sort(),
    [...scripts].sort(),
    'Add new scripts to index.html, and to docs/architecture.md.',
  );
  assert.deepEqual(
    loaded.map(f => f.slice(3, -3)),
    ['levels', 'icons', 'cast', 'scenes', 'ocean', 'sound', 'engines', 'main'],
    'The scripts share global names, so the order matters.',
  );
});

test('every script is a classic script, so the game also opens from the disk', () => {
  for (const f of scripts) {
    assert.doesNotThrow(() => new vm.Script(read(f), { filename: f }), `${f} does not parse as a classic script`);
    assert.doesNotMatch(read(f), /\brequire\(|\bmodule\.exports\b|\bimport\(/, `${f} uses modules`);
  }
});

test('nothing but the fonts comes from the network, and nothing is sent to it', () => {
  const hosts = new Set([...page.matchAll(/https?:\/\/([^/"]+)/g)].map(m => m[1]));
  assert.deepEqual([...hosts].sort(), ['fonts.googleapis.com', 'fonts.gstatic.com']);
  for (const f of [...scripts, 'css/game.css']) {
    for (const [, host] of read(f).matchAll(/https?:\/\/([^/"' ?]+)/g))
      assert.match(
        host,
        /^www\.w3\.org$|\.example$|^example\.com$/,
        `${f} names ${host}. Examples use reserved names such as shop.example.`,
      );
    /* the texts of the puzzles may show such a call, so quoted text does not count */
    assert.doesNotMatch(
      read(f).replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g, "''"),
      /\bfetch\(|XMLHttpRequest|sendBeacon|new WebSocket|EventSource|document\.cookie|\beval\(/,
      `${f} can talk to the network or run text as code`,
    );
  }
});

test('the save keeps its name and its fields, so nobody loses their pearls', () => {
  const main = read('js/main.js');
  assert.match(
    main,
    /KEY = 'deep-harness-v1'/,
    'Progress is stored under this key. If the format must change, read the old one too.',
  );
  const fresh = main.match(/FRESH = \{([^\n]*)\};/)?.[1] || '';
  for (const field of ['pearls', 'core', 'sound', 'timers', 'mid'])
    assert.match(fresh, new RegExp(`\\b${field}:`), `The saved field "${field}" is gone.`);
});

test('the project has nothing to install', () => {
  const { dependencies, devDependencies } = JSON.parse(read('package.json'));
  assert.deepEqual([dependencies, devDependencies], [undefined, undefined], 'See docs/decisions.md before adding one.');
});
