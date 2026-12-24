import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

function git(root, ...args) {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' })
  return result.status === 0 ? result.stdout.trim() : ''
}

function sourceHistory(root, paths) {
  const history = new Map()
  if (!paths.size || !existsSync(join(root, '.git'))) return { history, boundary: new Set() }

  // Shallow boundary commits make every file appear to have changed in the same commit.
  const shallow = git(root, 'rev-parse', '--git-path', 'shallow')
  const boundary = shallow && resolve(root, shallow)
  const incomplete = new Set(
    boundary && existsSync(boundary) ? readFileSync(boundary, 'utf8').split('\n') : [],
  )
  const log = git(root, 'log', '--format=%H %cI', '--name-only', '--no-renames', '--', ...paths)
  let commit
  for (const line of log.split('\n')) {
    if (/^[a-f0-9]{40,64} /.test(line)) commit = incomplete.has(line.split(' ')[0]) ? undefined : line
    if (!commit || !paths.has(line)) continue
    if (!history.has(line)) history.set(line, { commit, changed: incomplete.size > 0 })
    else history.get(line).changed = true
  }
  return { history, boundary: incomplete }
}

export function sourceInfo(rootDir, sources) {
  const paths = new Set(sources.map((source) => source.path))
  const { history, boundary } = sourceHistory(rootDir, paths)
  const versions = new Map()
  const result = {}
  for (const { path, name } of sources) {
    const pkg = path.split('/src/')[0]
    if (!versions.has(pkg)) {
      const manifest = JSON.parse(readFileSync(join(rootDir, pkg, 'package.json'), 'utf8'))
      versions.set(pkg, manifest.version)
    }
    const file = history.get(path)
    let commit = file?.commit
    // Several primitives share each implementation file. Isolate changes to the named
    // export once the file has a second revision. Other packages have one file per entry.
    if (pkg === 'packages/ui' && file?.changed && /^[A-Za-z_]\w*$/.test(name)) {
      const range = '/^export function ' + name + '(/,/^}$/:' + path
      commit = git(rootDir, 'log', '-1', '--no-patch', '--format=%H %cI', '-L', range) || commit
    }
    const [hash, updatedAt] = commit?.split(' ') ?? []
    const known = hash && !boundary.has(hash)
    result[path + '#' + name] = {
      version: versions.get(pkg),
      updatedAt: known ? updatedAt : null,
      revision: known ? hash.slice(0, 8) : null,
    }
  }
  return result
}
