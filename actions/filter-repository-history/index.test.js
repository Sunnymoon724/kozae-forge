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
  function filter(file = 'mirror.list') {
    const result = filterHistory(root, temp, file, process.env.FORGE_FILTER_REPO);
    return {...result, run: (...args) => git(result.directory, ...args)};
  }
  write('mirror.list', '# selected paths\nGame/\n자료/\n');
  return {root, temp, src, git, write, commit, filter};
}

test('mirror-file selects only listed files, folders and matching paths', t => {
  const {root, write} = fixture(t);
  write('paths', '# rules\r\nGame/Source/\r\nGame/Game.uproject\r\nDocs/**/*.md\r\n.github/\r\n');
  const allowed = new RegExp(pathFilter(root, 'paths'));
  for (const name of ['Game/Source/a.cpp', 'Game/Game.uproject', 'Docs/a.md', 'Docs/sub/a.md']) {
    assert.ok(allowed.test(name), name);
  }
  for (const name of ['Game/SourceOther/file', 'Game/Content/file', 'Game/GameXuproject', 'Docs/a.txt', '.github/workflows/ci.yml']) {
    assert.ok(!allowed.test(name), name);
  }
});

test('exclusions win in any order and respect directory boundaries and glob rules', t => {
  const {root, write} = fixture(t);
  write('mirror.list', [
    '  !Game/Content/  ', 'Game/', 'Game/Content/Keep/', '!Game/**/*.key',
    '!Game/Config/local.ini', '  # !Game/Source/', '.gitignore'
  ].join('\r\n'));
  const allowed = new RegExp(pathFilter(root, 'mirror.list'));
  for (const name of ['Game/ContentBackup/file', 'Game/Config/local.ini.bak', 'Game/Source/main.cpp', '.gitignore']) {
    assert.ok(allowed.test(name), name);
  }
  for (const name of ['Game/Content/Keep/a', 'Game/Content/a', 'Game/a.key', 'Game/sub/a.key', 'Game/Config/local.ini']) {
    assert.ok(!allowed.test(name), name);
  }
});

test('remove excluded paths from mixed commits and prune commits that only change them', t => {
  const {write, commit, filter, src} = fixture(t);
  write('mirror.list', 'Game/\n!Game/Content/\n.gitignore\n');
  write('Game/Source/a.cpp', 'one');
  write('Game/Content/old.asset', 'old');
  write('.gitignore', '*.tmp');
  commit('mixed');
  write('Game/Content/old.asset', 'changed');
  commit('asset only');
  src('rm', '-q', 'Game/Content/old.asset');
  write('Game/Source/a.cpp', 'two');
  commit('update');
  const {run} = filter();
  assert.equal(run('log', '--format=%s', 'main'), 'update\nmixed');
  for (const ref of ['main', 'main^']) {
    assert.equal(run('ls-tree', '-r', '--name-only', ref), '.gitignore\nGame/Source/a.cpp');
  }
});

test('empty lists skip publishing and missing or invalid lists cannot select all files', t => {
  const {root, write, filter} = fixture(t);
  for (const content of ['', '  # no active paths\r\n \r\n', '!Game/Content/\n']) {
    write('mirror.list', content);
    assert.equal(filter().hasHistory, false);
  }
  assert.throws(() => pathFilter(root, 'missing'), /ENOENT/);
  assert.throws(() => pathFilter(root, ''), /mirror-file/);
  for (const invalid of ['../outside', 'Game/\n!', 'Game/\n!../outside']) {
    write('mirror.list', invalid);
    assert.throws(() => pathFilter(root, 'mirror.list'), /Invalid mirror path/);
  }
});

test('preserve individual commits, metadata and deletions, pruning empty commits on every run', t => {
  const {src, write, commit, filter, root} = fixture(t);
  write('Private/token', 'excluded');
  write('GameBackup/notes', 'excluded');
  commit('private only');
  assert.equal(filter().hasHistory, false);
  write('Game/file', 'one');
  write('Other/a.key', 'excluded');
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
  assert.ok(fs.existsSync(path.join(root, 'Private/token')));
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
