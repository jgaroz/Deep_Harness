/* Loads the data, the rules and the artwork of the game the way the page does, but without a browser. */
const { spawnSync } = require('node:child_process'),
  fs = require('node:fs'),
  path = require('node:path');

const ROOT = path.join(__dirname, '..');
for (const f of ['js/levels', 'js/icons', 'js/cast', 'js/scenes', 'tools/solver']) require(path.join(ROOT, f));

const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');

/* Every file of the project, as paths with forward slashes: all that Git does not ignore, or all there is in a copy without Git. */
const walk = dir =>
  fs
    .readdirSync(path.join(ROOT, dir), { withFileTypes: true })
    .flatMap(f => (f.isDirectory() ? walk(`${dir}${f.name}/`) : [dir + f.name]));
function listed() {
  const git = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: ROOT });
  const names = git.status === 0 ? String(git.stdout).split('\0') : [];
  return [...new Set(names)].filter(f => f && fs.existsSync(path.join(ROOT, f)));
}
let all;
function files(dir = '') {
  all ??= fs.existsSync(path.join(ROOT, '.git')) ? listed() : walk('').filter(f => !/^(node_modules|shots)\//.test(f));
  return dir ? all.filter(f => f.startsWith(`${dir}/`)) : all;
}

module.exports = { ...globalThis, ROOT, read, files };
