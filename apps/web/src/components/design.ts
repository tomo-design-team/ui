import {
  auditCapeFrameHtml,
  buildTomoMcpPayload,
  buildStandaloneCapeDocument,
  injectRootMetadata,
  packTomoArchive,
  type CapeFrameSpec,
} from '@tomo-design/cape-adapter/browser'
import { buildCapeTokenCollection, resolveAppearanceVars, type AppearanceConfig } from '@tomo-design/tokens'
import { UI_VERSION } from '@tomo-design/ui'
import type { Entry } from '../catalog'

export function download(name: string, data: string | Uint8Array) {
  const url = URL.createObjectURL(
    new Blob([typeof data === 'string' ? data : new Uint8Array(data)], {
      type: name.endsWith('.json')
        ? 'application/json'
        : name.endsWith('.tomo')
          ? 'application/vnd.tomo.project+zip'
          : 'application/zip',
    }),
  )
  const a = document.createElement('a')
  a.download = name
  a.href = url
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 10000)
}

// Use the compiled Tailwind layers from this app only. The site chrome and global
// preset selectors stay out of the archive. Frame tokens are compiled separately.
export function frameStyles() {
  for (const sheet of Array.from(document.styleSheets)) {
    if (sheet.href && new URL(sheet.href).origin !== location.origin) continue
    const rules = Array.from(sheet.cssRules, (r) => r.cssText)
    if (!rules.some((r) => r.includes('--showcase-sheet:'))) continue
    const timings =
      rules.find((r) => r.includes('--motion-press-ease:'))?.match(/--motion-[\w-]+:[^;]+;/g) ?? []
    return [
      ':root{-webkit-font-smoothing:antialiased;' + timings.join('') + '}',
      ...rules.filter(
        (r) =>
          /^@(layer|keyframes|property)\b/.test(r) ||
          r.includes('prefers-reduced-motion') ||
          r.includes('data-motion='),
      ),
    ].join('\n')
  }
  throw new Error('预览样式尚未加载')
}
function snapshot(node: HTMLElement) {
  const copy = node.cloneNode(true) as HTMLElement
  const fields = node.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input,textarea')
  copy.querySelectorAll('input,textarea').forEach((field, i) => {
    if (field.getAttribute('type') === 'password') {
      field.removeAttribute('value')
      return
    }
    const value = fields[i].value
    if (field.tagName === 'TEXTAREA') field.textContent = value
    else field.setAttribute('value', value)
  })
  copy
    .querySelectorAll('script,link,iframe,object,embed,style,[data-name="Notifications"]')
    .forEach((el) => el.remove())
  copy.querySelectorAll('a').forEach((el) => el.removeAttribute('href'))
  return copy
}
export interface Source {
  node: HTMLElement
  width: number
  height: number
  suffix?: string
}
export function buildExport(item: Entry, appearance: AppearanceConfig, sources: Source[]) {
  const tokens = buildCapeTokenCollection(appearance),
    { skyCss, dataAttrs } = resolveAppearanceVars(appearance)
  const css = frameStyles()
  const frames = sources.map(({ node, width, height, suffix }) => {
    const name = item.name + (suffix ? ' · ' + suffix : ''),
      id = item.slug + (suffix ? '-' + suffix : '')
    const clone = snapshot(node)
    for (const [attr, value] of Object.entries(dataAttrs)) clone.setAttribute(attr, value)
    clone.classList.toggle('dark', appearance.mode === 'dark')
    clone.setAttribute('data-name', name)
    const fragmentHtml = injectRootMetadata(clone.outerHTML, {
      component: item.name,
      version: UI_VERSION,
      look: appearance.look,
      mode: appearance.mode,
    })
    const { html } = buildStandaloneCapeDocument({
      title: name,
      lang: node.ownerDocument.documentElement.lang,
      width,
      height,
      appearance,
      fragmentHtml,
      tokens,
      baseCss: css,
      extraCss:
        ':root{--tomo-stage:' +
        (skyCss || 'none') +
        '}body {color:var(--fg);background-color:var(--canvas);color-scheme:' +
        appearance.mode +
        '} body > :first-child {min-height:' +
        height +
        'px}',
      stageBackground: skyCss || 'var(--canvas)',
    })
    return { id, name, width, height, html } satisfies CapeFrameSpec
  })
  return {
    frames,
    tokens,
    save: () => {
      const archive = {
        name: item.name,
        tokens,
        pages: [{ id: 'showcase', name: item.name, themeId: appearance.mode, frames }],
      }
      download(item.slug + '.tomo', packTomoArchive(archive))
    },
  }
}
export function inspectFrame({ frames, tokens }: ReturnType<typeof buildExport>, index: number) {
  const frame = frames[index]
  const { setTokens, writeFrame } = buildTomoMcpPayload({
    tokens,
    frame: { ...frame, title: frame.name },
  })
  const { tool, ...args } = writeFrame
  return {
    html: frame.html,
    audit: auditCapeFrameHtml(frame.html),
    tomo: JSON.stringify(
      [
        { tool: 'set_tokens', arguments: setTokens },
        { tool, arguments: args },
      ],
      null,
      2,
    ),
  }
}
