const { spawnSync } = require('node:child_process');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

function run(cmd, args) {
  const result = spawnSync(cmd, args, { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error('Check failed: ' + args.join(' '));
}

run(process.platform === 'win32' ? 'python' : 'python3', ['-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_ledger.py']);
run(process.execPath, ['--test']);
// In an isolated copy, verify that excluding the exact boundary breaks the gate.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'poolcheck-boundary-'));
try {
  fs.mkdirSync(path.join(tmp, 'tests'));
  const core = fs.readFileSync('core.js', 'utf8');
  const mutant = core.replace('<= searchMinutes', '< searchMinutes');
  assert.notEqual(mutant, core);
  fs.writeFileSync(path.join(tmp, 'core.js'), mutant);
  fs.copyFileSync('tests/compare.test.cjs', path.join(tmp, 'tests/compare.test.cjs'));
  const broken = spawnSync(process.execPath, ['--test', '--test-reporter=tap', 'tests/compare.test.cjs'], {
    cwd: tmp, encoding: 'utf8'
  });
  assert.equal(broken.status, 1);
  assert.match(broken.stdout, /not ok .*search includes both 24-hour endpoints/);
  console.log('Broken boundary rejected');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
for (const suite of ['tour', 'walkthrough', 'entry', 'workflow', 'isolation', 'privacy', 'keyboard', 'reflow', 'worksheet', 'return', 'reminder', 'feedback']) {
  run(process.execPath, ['qa/' + suite + '.cjs']);
}
run(process.execPath, ['qa/contrast.cjs']);
run(process.execPath, ['qa/rapid.cjs']);
run(process.execPath, ['qa/rollover.cjs']);
run(process.execPath, ['qa/mobile.cjs']);
run(process.execPath, ['qa/history.cjs']);
run(process.platform === 'win32' ? 'python' : 'python3', ['scripts/package.py']);
