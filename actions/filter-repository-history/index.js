const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');

function readList(root, file) {
  if (!file?.trim() || path.isAbsolute(file)) throw new Error('Provide a repository-relative mirror-file');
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

function pathFilter(root, mirrorFile) {
  const included = [];
  const excluded = ['.github/workflows', 'destination-repo'];
  for (const rule of readList(root, mirrorFile)) {
    if (rule.startsWith('!')) excluded.push(rule.slice(1).trim());
    else included.push(rule);
  }

  // Exclusions take precedence over every inclusion, regardless of line order.
  const match = list => '(?:' + list.map(pattern).join('|') + ')(?:/|$)';
  const blocked = match(excluded);
  if (!included.length) return null;
  return '^(?!' + blocked + ')' + match(included);
}

function filterHistory(root, temp, mirrorFile, tool) {
  const regex = pathFilter(root, mirrorFile);
  if (!regex) {
    console.log('No paths selected in mirror-file. Skipping mirror.');
    return {directory: '', hasHistory: false};
  }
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
    env['INPUT_MIRROR-FILE']);
  fs.appendFileSync(env.GITHUB_OUTPUT, 'directory=' + directory + '\nhas-history=' + hasHistory + '\n');
}

module.exports = {filterHistory, pathFilter};
