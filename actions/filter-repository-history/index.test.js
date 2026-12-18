const test = require('node:test');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {filterHistory, pathFilter} = require('./index');

function fixture(t) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'forge-history-test-'));
  t.after(() => fs.rmSync(temp, {recursive: true, force: true}));
  const root = path.join(temp, 'source');
  fs.mkdirSync(root);
  function git(cwd, ...args) {
    return execFileSync('git', args, {cwd, encoding: 'utf8',
      env: {...process.env, GIT_AUTHOR_DATE: '2025-02-03T04:05:06+0900',
        GIT_COMMITTER_DATE: '2025-02-04T05:06:07+0900'}}).trim();
  }
  const src = (...args) => git(root, ...args);
  src('init', '-q', '-b', 'main');
  src('config', 'user.name', 'Test Author');
  src('config', 'user.email', 'author@example.org');
  src('config', 'commit.gpgsign', 'false');
  src('config', 'core.autocrlf', 'false');
  function write(file, data) {
    fs.mkdirSync(path.dirname(path.join(root, file)), {recursive: true});
    fs.writeFileSync(path.join(root, file), data);
  }
  function commit(message) {
    src('add', '-A');
    src('commit', '--allow-empty', '-qm', message);
  }
  function filter(include = 'include', exclude = 'exclude') {
    const result = filterHistory(root, temp, include, exclude, process.env.FORGE_FILTER_REPO);
    return {...result, run: (...args) => git(result.directory, ...args)};
  }
  write('include', '# selected paths\nGame/\n자료/\n');
  write('exclude', 'Game/Private/\nGame/**/*.key\n');
  return {root, temp, src, git, write, commit, filter};
}

test('path lists support legacy excludes, prefix boundaries and fail closed on invalid inputs', t => {
  const {root, write} = fixture(t);
  const allowed = new RegExp(pathFilter(root, '', 'exclude'));
  assert.ok(allowed.test('Game/PrivateOther/test'));
  for (const name of ['Game/Private/file', 'Game/a.key', 'Game/sub/a.key', '.github/workflows/ci.yml']) {
    assert.ok(!allowed.test(name));
  }
  write('empty', '# empty');
  assert.throws(() => pathFilter(root, 'empty', ''), /Empty/);
  assert.throws(() => pathFilter(root, 'missing', ''), /ENOENT/);
  assert.throws(() => pathFilter(root, '', ''), /Provide/);
});

test('preserve individual commits, metadata and deletions, pruning empty commits on every run', t => {
  const {src, write, commit, filter, root} = fixture(t);
  write('Game/Private/token', 'excluded');
  write('GameBackup/notes', 'excluded');
  commit('private only');
  assert.equal(filter().hasHistory, false);
  write('Game/file', 'one');
  write('Game/a.key', 'excluded');
  write('자료/표', '한글');
  commit('first abcdef123456\n\nbody');
  const meta = '%an %ae %ai %cn %ce %ci %B';
  const expected = src('log', '-1', '--format=' + meta);
  write('docs/note', 'excluded');
  commit('docs');
  commit('empty');
  write('Game/file', 'two');
  commit('second');
  const before = src('rev-parse', 'HEAD');
  const first = filter();
  assert.ok(first.hasHistory);
  assert.equal(first.run('rev-list', '--count', 'main'), '2');
  assert.equal(first.run('log', '-1', '--format=' + meta, 'main^'), expected);
  assert.equal(first.run('-c', 'core.quotePath=false', 'ls-tree', '-r', '--name-only', 'main'), 'Game/file\n자료/표');
  assert.equal(first.run('show', 'main^:Game/file'), 'one');
  assert.equal(first.run('show', 'main:Game/file'), 'two');
  assert.equal(src('rev-parse', 'HEAD'), before);
  const tip = first.run('rev-parse', 'main');
  assert.equal(filter().run('rev-parse', 'main'), tip);
  src('rm', '-q', 'Game/file');
  commit('remove');
  const next = filter();
  assert.equal(next.run('rev-parse', 'main^'), tip);
  assert.equal(next.run('log', '-1', '--format=%s'), 'remove');
  assert.ok(fs.existsSync(path.join(root, 'Game/Private/token')));
});

test('a merge with only excluded changes disappears, while relevant branch history survives', t => {
  const {src, write, commit, filter} = fixture(t);
  write('Game/base', 'base');
  commit('base');
  src('switch', '-qc', 'docs');
  write('notes', 'excluded');
  commit('docs only');
  src('switch', '-q', 'main');
  src('merge', '-q', '--no-ff', 'docs', '-m', 'merge docs');
  src('switch', '-qc', 'feature');
  write('Game/new', 'asset');
  commit('feature');
  src('switch', '-q', 'main');
  write('Game/other', 'text');
  commit('main change');
  src('merge', '-q', '--no-ff', 'feature', '-m', 'merge feature');
  const {run} = filter();
  assert.deepEqual(run('log', '--format=%s').split('\n').sort(), ['base', 'feature', 'main change', 'merge feature']);
  assert.equal(run('rev-list', '--parents', '-1', 'main').split(' ').length, 3);
});
