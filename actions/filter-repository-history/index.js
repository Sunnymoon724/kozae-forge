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

function pathspecs(root, mirrorFile) {
  const paths = [];
  let hasInclude = false;
  function add(value, exclude) {
    const name = value.replaceAll('\\', '/').replace(/^\.?\//, '').replace(/\/$/, '');
    if (!name || name.split('/').some(part => !part || part === '.' || part === '..')) {
      throw new Error('Invalid mirror path: ' + value);
    }
    const prefix = exclude ? ':(top,exclude,' : ':(top,';
    if (!name.includes('*')) {
      paths.push(prefix + 'literal)' + name);
      return;
    }
    // Only * and ** are wildcards. A matched directory includes its descendants.
    const glob = prefix + 'glob)' + name.replaceAll('?', '\\?').replaceAll('[', '\\[');
    paths.push(glob);
    if (!name.endsWith('**')) paths.push(glob + '/**');
  }

  for (const rule of readList(root, mirrorFile)) {
    const exclude = rule.startsWith('!');
    add(exclude ? rule.slice(1).trim() : rule, exclude);
    if (!exclude) hasInclude = true;
  }
  // Git would otherwise treat an exclusion-only pathspec as "include everything else".
  if (!hasInclude) return [];
  add('.github/workflows', true);
  add('destination-repo', true);
  return paths;
}

function filterHistory(root, temp, mirrorFile) {
  const paths = pathspecs(root, mirrorFile);
  if (!paths.length) {
    console.log('No paths selected in mirror-file. Skipping mirror.');
    return {directory: '', hasHistory: false};
  }
  const work = fs.mkdtempSync(path.join(temp, 'forge-mirror-'));
  const directory = path.join(work, 'mirror.git');
  const git = (cwd, ...args) => execFileSync('git', args, {cwd, encoding: 'utf8'}).trim();
  if (git(root, 'rev-parse', '--is-shallow-repository') === 'true') {
    throw new Error('Mirroring requires a full checkout of main (fetch-depth: 0)');
  }

  // The new repository starts with no refs. Reuse blobs by ID without checking out assets.
  const objects = git(root, 'rev-parse', '--path-format=absolute', '--git-path', 'objects');
  const format = git(root, 'rev-parse', '--show-object-format');
  git(work, 'init', '--quiet', '--bare', '--initial-branch=main', '--object-format=' + format, directory);
  fs.writeFileSync(path.join(directory, 'objects', 'info', 'alternates'), objects + '\n');

  // Keep binary commit messages intact and avoid buffering the entire export in memory.
  const stream = path.join(work, 'history.fi');
  function transfer(args, mode) {
    const fd = fs.openSync(stream, mode);
    const stdio = mode === 'r' ? [fd, 'ignore', 'inherit'] : ['ignore', fd, 'inherit'];
    try {
      execFileSync('git', args, {cwd: mode === 'r' ? directory : root, stdio});
    } finally {
      fs.closeSync(fd);
    }
  }
  try {
    transfer(['fast-export', '--no-data', '--no-renames', '--reencode=no',
      '--simplify-merges', '--use-done-feature', 'refs/heads/main', '--', ...paths], 'wx');
    transfer(['fast-import', '--quiet'], 'r');
  } finally {
    fs.rmSync(stream, {force: true});
  }
  const ref = git(directory, 'for-each-ref', '--format=%(refname)', 'refs/heads/main');
  return {directory, hasHistory: ref === 'refs/heads/main'};
}

if (require.main === module) {
  const env = process.env;
  const {directory, hasHistory} = filterHistory(env.GITHUB_WORKSPACE, env.RUNNER_TEMP,
    env['INPUT_MIRROR-FILE']);
  fs.appendFileSync(env.GITHUB_OUTPUT, 'directory=' + directory + '\nhas-history=' + hasHistory + '\n');
}

module.exports = {filterHistory};
