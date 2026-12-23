/* The docs and the harness: what they say has to be true. Agents believe every word of it. */
const { test } = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  g = require('./helpers');

const { LEVELS, ZONES, ROOT, read, files } = g,
  { scripts, engines } = JSON.parse(read('package.json')),
  DOCS = files().filter(f => f.endsWith('.md')),
  GUIDES = ['AGENTS.md', 'CONTRIBUTING.md', ...files('docs').filter(f => f.endsWith('.md'))];
const TYPES = [...new Set(LEVELS.flatMap(l => l.stages.map(s => s.type)))];

/* the name that GitHub gives to a heading */
const anchor = heading =>
  heading
    .toLowerCase()
    .replace(/[^\w\- ]/g, '')
    .trim()
    .replaceAll(' ', '-');
const anchors = name => [...read(name).matchAll(/^#+ (.+)$/gm)].map(m => anchor(m[1]));

test('every link and every picture leads to something that exists', () => {
  for (const doc of DOCS)
    for (const [, link] of read(doc).matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^https:/.test(link)) continue;
      if (link.startsWith('../../actions/')) {
        const file = `.github/workflows/${path.basename(link.replace('/badge.svg', ''))}`;
        assert.ok(files().includes(file), `${doc} links to the workflow ${file}, which does not exist`);
        continue;
      }
      const [to, id] = link.split('#'),
        file = to ? path.posix.join(path.posix.dirname(doc), to) : doc;
      assert.ok(fs.existsSync(path.join(ROOT, file)), `${doc} links to ${link}, which does not exist`);
      if (id) assert.ok(anchors(file).includes(id), `${doc} links to ${link}, and ${file} has no such heading`);
    }
});

test('every file and command that the docs mention exists', () => {
  for (const doc of DOCS) {
    const text = read(doc);
    for (const [, name] of text.matchAll(/`((?:js|css|tools|tests|docs|\.github|\.claude)\/[\w./-]+)`/g))
      assert.ok(fs.existsSync(path.join(ROOT, name)), `${doc} mentions ${name}, which does not exist`);
    for (const [, name] of text.matchAll(/\bnpm run (?:--silent )?([\w:]+)/g))
      assert.ok(scripts[name], `${doc} mentions "npm run ${name}", which package.json does not have`);
    for (const [, name] of text.matchAll(/\bnode ((?:--\S+ )*)?(\S+\.js)/g).map(m => [m[0], m[2]]))
      assert.ok(fs.existsSync(path.join(ROOT, name)), `${doc} runs ${name}, which does not exist`);
  }
});

test('AGENTS.md has a line for every script and every command, and stays short', () => {
  const guide = read('AGENTS.md');
  for (const f of [...files('js'), ...files('css'), ...files('tools')])
    assert.ok(guide.includes(`| \`${f}\``), `Say what ${f} is for, in the map of AGENTS.md`);
  for (const name of Object.keys(scripts)) {
    const command = ['start', 'test'].includes(name) ? `npm ${name}` : `npm run ${name}`;
    assert.ok(guide.includes(`| \`${command}`), `Say what "${command}" does, in the commands of AGENTS.md`);
  }
  assert.ok(guide.split('\n').length <= 150, 'Agents read AGENTS.md for every task. Move details to docs/.');
});

test('docs/architecture.md lists the global names of every script', () => {
  const guide = read('docs/architecture.md');
  for (const f of files('js')) {
    const source = read(f),
      names = [
        ...(source.match(/Object\.assign\(g, \{([^}]*)\}/)?.[1] || '').split(',').map(n => n.trim().split(':')[0]),
        ...[...source.matchAll(/^ {2}g\.(\w+) = /gm)].map(m => m[1]),
      ].filter(Boolean),
      row = guide.split('\n').find(line => line.startsWith(`| \`${path.basename(f)}\``));
    assert.ok(row, `docs/architecture.md has no row for ${f}`);
    const listed = [...row.split('|')[2].matchAll(/`(\w+)`/g)].map(m => m[1]);
    assert.deepEqual(listed.sort(), names.sort(), `Correct the row of ${f} in docs/architecture.md`);
  }
});

test('docs/levels.md describes every field of the level data', () => {
  const guide = read('docs/levels.md'),
    sections = Object.fromEntries(
      guide
        .split(/^### /m)
        .slice(1)
        .map(s => [s.split('\n')[0].trim(), s]),
    );
  assert.deepEqual(Object.keys(sections).sort(), [...TYPES].sort(), 'One section per type of puzzle');
  for (const field of new Set(LEVELS.flatMap(l => Object.keys(l))))
    assert.match(guide, new RegExp(`^\\| \`${field}\``, 'm'), `The field "${field}" of a dive is not described`);
  for (const s of LEVELS.flatMap(l => l.stages))
    for (const field of Object.keys(s)) {
      if (['type', 'title', 'slots'].includes(field)) continue;
      const known = new RegExp(`^\\| \`${field}\``, 'm').test(sections[s.type]);
      assert.ok(known, `The field "${field}" of the puzzle type "${s.type}" is not described`);
    }
});

test('the numbers and names in the docs and on the page are the ones of the course', () => {
  const wrong = [];
  const count = (name, pattern, right) => {
    for (const m of read(name).matchAll(pattern))
      if (Number(m[1]) !== right) wrong.push(`${name} says "${m[0].replace(/\s+/g, ' ')}": it has to be ${right}`);
  };
  /* what the changelog says about an old version stays as it was */
  for (const name of [...DOCS.filter(f => f !== 'CHANGELOG.md'), 'index.html', 'package.json']) {
    /* "of 100 dives" is about the odds of a chain, not about the course */
    count(name, /(?<!\bof )\b(\d+)(?: short)?\s+dives\b/g, LEVELS.length);
    count(name, /\b(\d+)\s+terms\b/g, LEVELS.flatMap(l => l.codex).length);
    count(name, /\b(\d+)\s+types\s+of\s+puzzle/g, TYPES.length);
    count(name, /\b(\d+)\s+puzzles\b/g, LEVELS.flatMap(l => l.stages).length);
  }
  /* one row per zone, with the names of its dives in order */
  const table = read('README.md').split('\n');
  ZONES.forEach((zone, z) => {
    const cells = table.find(line => line.startsWith(`| **${zone.name}**, ${zone.depth} `))?.split('|') || [],
      names = LEVELS.filter(l => l.zone === z).map(l => l.name);
    if (cells[2]?.trim() !== zone.topic || cells[3].trim() !== names.join('<br>'))
      wrong.push(`README.md, "What you learn": the row of the ${zone.name} has to list ${names.join(', ')}`);
  });
  assert.deepEqual(wrong, [], 'Correct these places');
});

test('the harness of the project is wired up', () => {
  assert.match(read('CLAUDE.md'), /^@AGENTS\.md$/m, 'CLAUDE.md has to import AGENTS.md');
  const settings = JSON.parse(read('.claude/settings.json'));
  assert.deepEqual(Object.keys(settings).sort(), ['$schema', 'hooks'], 'Permissions belong to each person');
  for (const hook of Object.values(settings.hooks).flatMap(list => list.flatMap(x => x.hooks))) {
    const script = hook.args[0].replace('${CLAUDE_PROJECT_DIR}/', '');
    assert.ok(files('tools').includes(script), `.claude/settings.json runs ${script}, which does not exist`);
    assert.match(read(script), new RegExp(`what === '${hook.args[1]}'`), `${script} does not know "${hook.args[1]}"`);
  }
  for (const { runtimeArgs } of JSON.parse(read('.claude/launch.json')).configurations)
    assert.ok(files().includes(runtimeArgs[0]), `.claude/launch.json runs ${runtimeArgs[0]}, which does not exist`);
});

test('every skill can be found and leads to a guide', () => {
  const skills = files('.claude/skills');
  assert.ok(skills.length, 'there are no skills');
  for (const file of skills) {
    const [, folder] = file.match(/^\.claude\/skills\/([a-z0-9-]+)\/SKILL\.md$/) || [];
    assert.ok(folder, `${file}: a skill is a folder with a SKILL.md, named in lowercase with hyphens`);
    const [, head, body] = read(file).match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) || [];
    assert.ok(head, `${file} needs a name and a description between two lines of ---`);
    const field = name => head.match(new RegExp(`^${name}: (.+)$`, 'm'))?.[1] || '';
    assert.equal(field('name'), folder, `${file}: the name has to be the name of the folder`);
    assert.match(field('description'), /Use it /, `${file}: the description has to say when to use the skill`);
    assert.ok(field('description').length <= 1024, `${file}: the description is too long`);
    assert.doesNotMatch(field('description'), /: /, `${file}: a colon and a space break the header`);
    assert.ok(body.split('\n').length < 60, `${file} is long. Put the knowledge in docs/ and link to it.`);
  }
});

test('the checks on GitHub run the commands of the project, on versions of Node that it supports', () => {
  const flow = read('.github/workflows/checks.yml'),
    oldest = Number(engines.node.match(/\d+/)[0]),
    versions = [...flow.matchAll(/node-version: (\d+)/g)].map(m => Number(m[1]));
  assert.equal(Math.min(...versions), oldest, 'One job has to use the oldest version in package.json');
  for (const command of ['npm test', 'npm run test:browser', 'npm run format'])
    assert.ok(flow.includes(`run: ${command}`), `checks.yml does not run "${command}"`);
  assert.match(flow, /^permissions:\n {2}contents: read$/m, 'The checks need no other permission');
});

test('every guide can be reached from AGENTS.md', () => {
  const guide = read('AGENTS.md');
  for (const name of GUIDES.filter(f => f !== 'AGENTS.md')) assert.ok(guide.includes(`(${name})`), name);
});
