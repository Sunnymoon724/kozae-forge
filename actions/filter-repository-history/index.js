const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');

function readList(root, file) {
  if (!file) return [];
  const full = fs.realpathSync(path.resolve(root, file));
  const relative = path.relative(fs.realpathSync(root), full);
  if (path.isAbsolute(relative) || relative.split(path.sep)[0] === '..') {
    throw new Error('Path list must be inside the source repository');
  }
  return fs.readFileSync(full, 'utf8').split(/\r?\n/).map(line => line.trim())
    .filter(line => line && !line.startsWith('#'));
}

function pattern(value) {
  const name = value.replaceAll('\\', '/').replace(/^\.?\//, '').replace(/\/$/, '');
  if (!name || name.split('/').some(part => !part || part === '.' || part === '..')) {
    throw new Error('Invalid mirror path: ' + value);
  }
  // Match from the repository root, including descendants but not sibling prefixes.
  return name.replace(/\*\*\/|\*\*|\*|[.+?^${()|[\]\\]/g, part => {
    if (part === '**/') return '(?:.*/)?';
    if (part === '**') return '.*';
    if (part === '*') return '[^/]*';
    return '\\' + part;
  });
}

function pathFilter(root, includeFile, excludeFile) {
  if (!includeFile && !excludeFile) throw new Error('Provide an include-file or exclude-file');
  const include = readList(root, includeFile);
  if (includeFile && !include.length) throw new Error('Empty include-file');
  const exclude = ['.github/workflows', 'destination-repo', ...readList(root, excludeFile)];
  const match = paths => '(?:' + paths.map(pattern).join('|') + ')(?:/|$)';
  return '^(?!' + match(exclude) + ')' + (include.length ? match(include) : '');
}

function filterHistory(root, temp, includeFile, excludeFile, tool) {
  const regex = pathFilter(root, includeFile, excludeFile);
  const work = fs.mkdtempSync(path.join(temp, 'forge-mirror-'));
  const directory = path.join(work, 'mirror.git');
  const run = (exe, args, cwd = work) => execFileSync(exe, args, {cwd, stdio: 'inherit'});
  if (!tool) {
    const target = path.join(work, 'tools');
    run('python', ['-I', '-m', 'pip', 'install', '--disable-pip-version-check', '--only-binary=:all:',
      '--target', target, 'git-filter-repo==2.47.0']);
    tool = path.join(target, 'git_filter_repo.py');
  }
  // Share immutable Git objects locally. Only the temporary clone's refs are rewritten.
  run('git', ['clone', '--bare', '--shared', '--no-tags', '--single-branch', '--branch', 'main', root, directory]);
  run('git', ['remote', 'remove', 'origin'], directory);
  run('python', ['-I', tool, '--force', '--no-gc', '--path-regex', regex,
    '--prune-empty', 'always', '--prune-degenerate', 'always',
    '--preserve-commit-hashes', '--preserve-commit-encoding'], directory);
  const refs = execFileSync('git', ['for-each-ref', '--format=%(refname)', 'refs/heads/main'],
    {cwd: directory, encoding: 'utf8'});
  return {directory, hasHistory: refs.trim() === 'refs/heads/main'};
}

if (require.main === module) {
  const env = process.env;
  const {directory, hasHistory} = filterHistory(env.GITHUB_WORKSPACE, env.RUNNER_TEMP,
    env['INPUT_INCLUDE-FILE'], env['INPUT_EXCLUDE-FILE']);
  fs.appendFileSync(env.GITHUB_OUTPUT, 'directory=' + directory + '\nhas-history=' + hasHistory + '\n');
}

module.exports = {filterHistory, pathFilter};
