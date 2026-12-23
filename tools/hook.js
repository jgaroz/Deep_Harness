/* Feedback that a coding agent gets without asking for it. .claude/settings.json calls this script after every edit
   and at the end of every turn. Other agents can call it too: see docs/harness.md.

     node tools/hook.js edited js/main.js    the file must parse
     node tools/hook.js finished             the quick tests must pass, unless nothing has changed

   Exit code 0: all is well. 2: the message is for the agent, which goes on working. 1: the message is for the person. */
const { spawnSync } = require('node:child_process'),
  fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm');

const ROOT = path.join(__dirname, '..');

/* The agent describes the event as JSON on standard input. By hand there is none, so this does not wait for long. */
function readEvent() {
  return new Promise(resolve => {
    let text = '';
    const end = () => {
      try {
        resolve(JSON.parse(text));
      } catch {
        resolve({});
      }
    };
    if (process.stdin.isTTY) return end();
    process.stdin.setEncoding('utf8').on('data', part => (text += part));
    process.stdin.on('end', end).on('error', end);
    setTimeout(end, 1000);
  });
}

function edited(file) {
  const full = path.resolve(ROOT, file || ''),
    name = path.relative(ROOT, full).replaceAll('\\', '/');
  if (name.startsWith('..') || path.isAbsolute(name) || !fs.existsSync(full)) return 0;
  try {
    if (name.endsWith('.js')) new vm.Script(fs.readFileSync(full, 'utf8'), { filename: name });
    if (name.endsWith('.json')) JSON.parse(fs.readFileSync(full, 'utf8'));
    return 0;
  } catch (e) {
    const where = e.stack.split('\n    at ')[0].trim();
    console.error(`${name} does not parse. Fix this before you go on:\n${where}`);
    return 2;
  }
}

function finished(again) {
  const git = spawnSync('git', ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' });
  if (git.status === 0 && !git.stdout.trim()) return 0;
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    ['--test', '--test-reporter=spec', 'tests/*.test.js'],
    { cwd: ROOT, encoding: 'utf8' },
  );
  if (!status) return 0;
  const report = (stdout.split('failing tests:')[1] || stdout + stderr)
    .split('\n')
    .filter(line => line.trim() && !/^\s+at /.test(line))
    .slice(0, 60)
    .join('\n');
  /* the agent is sent back once; if that did not help, a person has to know */
  if (again) console.error(`The quick tests still fail. See: npm test\n${report}`);
  else
    console.error(
      `The quick tests fail. Fix the cause, not the test. If the failure is not yours, say so and stop.\n${report}`,
    );
  return again ? 1 : 2;
}

async function main([what, file]) {
  if (what === 'edited') return edited(file || (await readEvent()).tool_input?.file_path);
  if (what === 'finished') return finished((await readEvent()).stop_hook_active);
  console.error('Use: node tools/hook.js edited <file>, or node tools/hook.js finished');
  return 1;
}

main(process.argv.slice(2)).then(code => process.exit(code));
