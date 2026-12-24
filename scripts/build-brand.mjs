import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join, posix } from 'node:path'
import { sourceInfo } from './source-info.mjs'
import { demoStyles } from '../apps/web/cli/build-style.mjs'
import { brandCatalog } from '../apps/web/src/brand-catalog.ts'

// The two demos ship editable source. Resolve the private workspace imports
// locally so consumers only need public React dependencies.
function localImports(source, path) {
  return source.replace(/from '@tomo-design\/(ui|tokens|motion|blocks)'/g, (_, pkg) => {
    const target = pkg === 'blocks' ? 'blocks/ApprovalRequest' : pkg + '/index'
    const rel = posix.relative(posix.dirname(path), 'tomo/' + target)
    return "from '" + (rel.startsWith('.') ? rel : './' + rel) + ".js'"
  })
}

export async function buildBrand({ root, read, version, collect, files, items }) {
  const web = 'apps/web/'
  const publicDir = join(root, web, 'public')
  const images = {}
  const urls = []
  const brand = readdirSync(join(publicDir, 'brand')).filter((name) => /\.(webp|svg)$/.test(name)).sort()
  for (const file of [...brand, 'tomo.svg']) {
    if (!/^[A-Za-z0-9-]+\.(webp|svg)$/.test(file)) throw new Error('Invalid image name: ' + file)
    const data = readFileSync(join(publicDir, file === 'tomo.svg' ? '' : 'brand', file))
    images['assets/' + file] = data.toString('base64')
    urls.push("  '" + file + "': new URL('../assets/" + file + "', import.meta.url).href,")
  }

  const kit = {
    'index.ts': "export * from './components/brand-kit'\n",
    'components/brand-kit.tsx': read(web + 'src/components/brand-kit.tsx'),
    'components/brand-url.ts': [
      'const urls: Record<string, string> = {', ...urls, '}',
      'export function brandUrl(file: string, _thumbnail = false) { return urls[file] }', '',
    ].join('\n'),
  }
  Object.assign(files, kit)
  files['styles/tomo.css'] = await demoStyles()
  files['components/brand.tsx'] = localImports(read(web + 'src/components/brand.tsx'), 'components/brand.tsx')
  const pkg = JSON.parse(read(web + 'package.json'))
  const ui = JSON.parse(read('packages/ui/package.json'))
  const versions = { ...ui.dependencies, ...pkg.dependencies }

  const info = sourceInfo(root, brandCatalog.map(({ source, name }) => ({
    path: web + 'src/' + source, name,
  })))
  for (const entry of brandCatalog) {
    const paths = new Set([entry.entry, ...Object.keys(kit), ...Object.keys(images)])
    const deps = new Set(['react'])
    if (entry.style) {
      const { source: page, style: css } = entry
      files[entry.entry] = read(web + 'cli/' + entry.entry)
      files[page] = localImports(read(web + 'src/' + page), page)
      files[css] = read(web + 'src/' + css).replaceAll(':root', '.tomo-demo')
      for (const path of [page, css, 'styles/tomo.css', 'components/brand.tsx']) paths.add(path)
      const sources = {}
      const internal = new Set()
      for (const name of ['ui', 'tokens', 'motion']) {
        collect('packages/' + name + '/src/index.ts', name, internal, deps, sources)
      }
      if (entry.slug === 'tomo-assistant') collect('packages/blocks/src/ApprovalRequest.tsx', 'blocks', internal, deps, sources)
      for (const name of internal) {
        const path = 'tomo/' + name
        files[path] = localImports(sources[name], path)
        paths.add(path)
      }
      deps.add('react-dom')
    }
    const dependencies = [...deps].filter((name) => !name.startsWith('@tomo-design/')).sort()
    const install = dependencies.map((name) => {
      if (!versions[name] || versions[name].startsWith('workspace:')) throw new Error('Missing public package ' + name)
      return name + '@' + versions[name]
    })
    const guide = entry.name.replaceAll(' ', '') + '.md'
    const component = entry.entry.replace('.tsx', '')
    const example = entry.slug === 'tomo-brand'
      ? ["import { TomoAvatar, TomoIllustration, TomoLogo } from './tomo-brand'",
         '', 'export default function Example() {', '  return <>', '    <TomoLogo mode="light" />',
         '    <TomoAvatar friend="designer" size={48} />', '    <TomoIllustration scene="designer" width={240} />', '  </>', '}']
      : ["import " + component + " from './" + entry.slug + "/" + component + "'", '',
         'export default function Example() {', "  return <" + component + " locale=\"en\" appearance={{ look: 'glass', mode: 'light' }} />", '}']
    files[guide] = [
      '# ' + entry.name, '', entry.description, '',
      '保留目录结构，在 React 19 + TypeScript + Vite 项目中使用。示例假定目录名为 ' + entry.slug + '。', '',
      ...(entry.style ? ['示例支持 locale="zh-CN"（默认）和 locale="en"。样式使用 CSS @scope，请使用支持该特性的现代浏览器。', ''] : []),
      '在宿主项目中按需补齐依赖，已有兼容版本可跳过。', '', '~~~sh', 'pnpm add ' + install.join(' '), '~~~',
      '', '~~~tsx', ...example, '~~~', '',
      'assets/ 下的 SVG 和 WebP 可单独使用。入口 index.ts 还导出 friends、art 以及三个图片组件。',
      '从 `friends` 选取角色后，用 `<TomoAvatar friend={friend.id} />` 和 `<TomoIllustration scene={friend.scene} />` 显示配套头像和大图。原图地址分别为 `friend.src` 和 `art[friend.scene]`。',
      ...(entry.slug === 'tomo-friends' ? ['切换 `accent`、`look` 或 `mode` 会依次预览 9 个角色，同时修改多项只前进一位。点击「使用这个头像」才会应用选择。'] : []),
      '两个场景示例均使用本地数据。头像和审批结果只保留在组件状态中。', '',
    ].join('\n')
    paths.add(guide)
    // A change to an illustration, stylesheet or transitive helper is a real bundle revision too.
    const hash = createHash('sha256')
    for (const path of paths) hash.update(path + '\0').update(files[path] ?? images[path]).update('\0')
    items.push({
      name: entry.slug, title: entry.name, description: entry.description, files: [...paths], dependencies,
      sourceInfo: {
        ...info[web + 'src/' + entry.source + '#' + entry.name],
        version, revision: hash.digest('hex').slice(0, 8),
      },
      'x-tomo': {
        slug: entry.slug, kind: 'brand', category: 'Tomo IP', keywords: entry.keywords,
        looks: ['standard', 'glass', 'studio'],
      },
    })
  }
  return images
}
