import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { constants, deflateRawSync } from 'node:zlib'
import { createElement } from 'react'
import { describe, expect, it } from 'vitest'
import { GLASS_DEFAULT_STAGE } from '@tomo-design/tokens'
import type { TokenCollection } from '@tomo-design/tokens/types'
import { renderComponentToCapeFrame } from './index.js'
import {
  auditCapeFrameHtml,
  buildCapeMcpPayload,
  buildStandaloneCapeDocument,
  compileTokensCss,
  injectRootMetadata,
  packCapeArchive,
  packTomoArchive,
  readZip,
  safePath,
  unpackCapeArchive,
  unpackDesignArchive,
  unpackTomoArchive,
  validateTokenCollection,
  writeZip,
} from './browser.js'

const tokens: TokenCollection = {
  activeThemeId: 'dark',
  themes: [
    { id: 'default', name: 'Default' },
    { id: 'dark', name: 'Dark' },
  ],
  tokens: [
    { id: 'ink', name: 'color.ink', group: 'Text', type: 'color', value: '#123', themes: { dark: '#eee' } },
    { id: 'label', name: 'label', type: 'color', value: '{ink}' },
    { id: 'gap', name: 'gap', type: 'number', value: '1.5rem' },
  ],
}
const meta = {
  component: 'save',
  version: '1.1',
  look: 'glass',
  mode: 'dark',
  props: { value: '"&<hi>\'' },
} as const
function render() {
  return renderComponentToCapeFrame(createElement('button', { 'data-name': 'Save' }, 'Save'), {
    title: 'Save & go',
    component: 'save',
    width: 480,
    height: 300,
    appearance: meta,
    props: meta.props,
    tokens,
    baseCss: '*{box-sizing:border-box}',
    extraCss: 'button{color:var(--label)}',
    stageBackground: '#222',
  })
}
// A 2 x 1 RGB PNG. Tomo uses its aspect ratio when seeding frame bounds.
const png = Uint8Array.from(
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAAD0lEQVR4nGP4//8/AwMDAA74Av7Ji4P1AAAAAElFTkSuQmCC',
    'base64',
  ),
)
function archive() {
  const frame = render()
  return packCapeArchive({
    name: '合成项目',
    tokens,
    coverPng: png,
    pages: [
      {
        id: 'page',
        name: 'Buttons',
        themeId: 'dark',
        frames: [
          { ...frame, name: frame.title, previewPng: png, x: -120, y: 40 },
          {
            id: 'next',
            name: 'Next',
            width: 240,
            height: 160,
            html: '<body style="background:red;width:1px;min-height:0px"><p>Next</p></body>',
            css: 'p{color:blue}',
          },
        ],
      },
    ],
  })
}

describe('static markup', () => {
  it('preserves the optional language through static rendering and .tomo round trips', () => {
    expect(render().html).toContain('<html><head>')
    const frames = ['zh-CN', 'en'].map((lang) => ({
      ...renderComponentToCapeFrame(createElement('button', null, 'Tomo'), {
        component: 'button', id: lang, title: lang, lang,
      }),
      name: lang,
    }))
    const bytes = packTomoArchive({ name: 'Demo', pages: [{ id: 'p', name: 'Demo', frames }] })
    for (const frame of unpackTomoArchive(bytes).project.pages[0].frames)
      expect(frame.html).toContain('<html lang="' + frame.id + '"><head>')
  })
  it('escapes the document language and still rejects font URLs in exported styles', () => {
    const options = { title: 'Test', fragmentHtml: '<p>Test</p>' }
    const { html } = buildStandaloneCapeDocument({ ...options, lang: 'en"><script>&' })
    expect(html).toContain('<html lang="en&quot;&gt;&lt;script&gt;&amp;"><head>')
    expect(() =>
      buildStandaloneCapeDocument({ ...options, css: '@font-face{font-family:Inter;src:url(./Inter.woff2)}' }),
    ).toThrow('External resources are not allowed')
  })
  it('renders editable SSR and resolves aliases for the active theme', () => {
    const frame = render()
    expect(frame.html).toContain('<title>Save &amp; go</title>')
    expect(frame.html).toContain(
      'data-look="glass" data-mode="dark" style="margin:0;width:480px;min-height:300px"',
    )
    expect(frame.css).toContain('--label: #eee;')
    expect(frame.css).toContain('body{background:#222}')
    expect(frame.fragmentHtml).toContain('data-name="Save"')
    expect(frame.audit).toMatchObject({ ok: true, dataNameCount: 1, tokenRefCount: 1 })
  })
  it.each(['<svg viewBox="0 0 1 1"/>', '<input disabled />', '<img alt="a > b">'])(
    'injects safe metadata once on %s',
    (root) => {
      const fragment = '<!-- <div> -->' + root + '<br>'
      const output = injectRootMetadata(fragment, meta)
      expect(injectRootMetadata(output, meta)).toBe(output)
      expect(output).toContain('data-tomo-component="save"')
      expect(output).toContain('&amp;&lt;hi&gt;&#39;')
      expect(output.endsWith(root.endsWith('/>') ? '/><br>' : '><br>')).toBe(true)
      expect(output).not.toContain('<hi>')
    },
  )
  it.each([
    '<SCRIPT>alert(1)</SCRIPT>',
    '<img src="https://example.org/a">',
    '<a href=http://example.org>',
    '<img/src="https://example.org/a">',
    '<img srcset="data:image/png;base64,AA 1x, https://example.org 2x">',
    '<img src="//example.org">',
    '<style>p{background:url( https://example.org )}</style>',
    '<div style="background:u\\72l(https://example.org)">',
    '<a href="&#106;avascript:bad">',
    '<svg onload="bad()"/>',
    '<style>@import "https://example.org"</style>',
    '<iframe srcdoc="bad">',
  ])('rejects unsafe HTML %s', (fragmentHtml) => {
    expect(auditCapeFrameHtml(fragmentHtml).ok).toBe(false)
    expect(() => buildStandaloneCapeDocument({ fragmentHtml, title: 'Test' })).toThrow()
  })
  it('allows local SVG references and rejects stylesheet breakouts', () => {
    expect(auditCapeFrameHtml('<svg><use href="#one" fill="url(#color)"/></svg>').ok).toBe(true)
    expect(() =>
      buildStandaloneCapeDocument({ fragmentHtml: '<p/>', title: 'Test', css: '</style><div>' }),
    ).toThrow()
  })
  it('creates Cape and Tomo write plans', () => {
    const frame = render()
    const cape = buildCapeMcpPayload({ frame, tokens, project: 'Demo', page: 'Buttons' })
    expect(cape.writeFrame).toMatchObject({
      tool: 'write_frame',
      html: frame.html,
      width: 480,
      frame: 'Save & go',
    })
    expect(cape.setTokens).toMatchObject({
      tokens: { '--label': 'var(--color-ink)' },
      groups: { '--color-ink': 'Text' },
      themes: [{ action: 'add', name: 'Dark', values: { '--color-ink': '#eee' } }],
    })
    const tomo = buildCapeMcpPayload({ frame, tokens, target: 'tomo', existingThemes: ['Dark'] })
    expect(tomo.setTokens.collection).toEqual(tokens)
    expect(tomo.setTokens.themes?.[0]).toMatchObject({ action: 'set', theme: 'Dark' })
    expect(tomo.writeFrame).toMatchObject({
      tool: 'write_html',
      frameId: 'save',
      viewportWidth: 480,
      minHeight: 300,
    })
    expect(tomo.writeFrame.html).not.toContain('<meta')
  })
})

describe('Tomo token rules', () => {
  it.each([
    'a;',
    'a<',
    'b>',
    '\\66',
    '/*',
    '*/',
    '@import',
    '!important',
    'url (foo)',
    'image-set(a)',
    'expression(a)',
    'HTTP:',
    'https:',
    'JavaScript:',
    'file:',
    'data:',
    'a\n',
    '{missing}',
    '{label}',
    'calc(1',
    '"broken',
  ])('blocks %s', (value) => {
    const bad = structuredClone(tokens)
    bad.tokens[0].type = 'string'
    bad.tokens[0].themes = { dark: value }
    expect(validateTokenCollection(bad).ok).toBe(false)
    expect(() => packCapeArchive({ name: 'Bad', pages: [], tokens: bad })).toThrow(/tokens/)
  })
  it('rejects duplicate CSS names and mismatched token types', () => {
    const copy = structuredClone(tokens)
    copy.tokens[1].name = '--color-ink'
    expect(() => compileTokensCss(copy)).toThrow(/Duplicate/)
    copy.tokens[1].name = 'label'
    copy.tokens[2].value = 'red'
    expect(validateTokenCollection(copy).ok).toBe(false)
  })
})

describe('ZIP and Cape', () => {
  it('uses the Tomo manifest, dimensions, path conventions and binary previews', () => {
    const bytes = archive(),
      entries = readZip(bytes),
      result = unpackCapeArchive(bytes)
    expect(result.capeMeta).toEqual({ format: 1, app: 'Tomo' })
    expect(result.coverPng).toEqual(png)
    expect(result.previews.save).toEqual(png)
    expect(result.tokens).toEqual(tokens)
    const project = JSON.parse(new TextDecoder().decode(entries.get('project.json')))
    expect(project.pages[0].frames[0]).toEqual({
      id: 'save',
      name: 'Save & go',
      width: 480,
      x: -120,
      y: 40,
      file: 'page-1/frame-1/index.html',
    })
    expect(entries.has('page-1/frame-1/shot.png')).toBe(true)
    expect(result.project.pages[0].frames[1]).toMatchObject({ x: 480, y: 0, width: 240, height: 160 })
    expect(result.project.pages[0].frames[1].html).toContain('<style>p{color:blue}</style>')
    expect(result.project.pages[0].frames[1].html).toContain('background:red;width:240px;min-height:160px')
  })
  it.each(['/bad', '../a', 'a/../b', 'a\\b', 'a:b', 'a\x01', 'a//b', './a'])(
    'rejects unsafe ZIP path %s',
    (path) => {
      expect(() => safePath(path)).toThrow()
    },
  )
  it('keeps the actual viewport when a comment contains an example body', () => {
    const frame = {
      id: 'f',
      name: 'Test',
      width: 350,
      height: 200,
      html: '<!-- <body> --><body><p>Test</p></body>',
    }
    const bytes = packCapeArchive({ name: 'Test', pages: [{ id: 'p', name: 'Page', frames: [frame] }] })
    expect(unpackCapeArchive(bytes).project.pages[0].frames[0].height).toBe(200)
  })
  it('rejects tampering, unsafe manifest references and missing files', () => {
    const data = archive()
    data[46] ^= 1
    expect(() => readZip(data)).toThrow()
    const entries = readZip(archive())
    entries.delete('page-1/frame-1/index.html')
    expect(() => unpackCapeArchive(writeZip(entries))).toThrow(/Missing Cape entry/)
    entries.set(
      'project.json',
      new TextEncoder().encode(
        '{"name":"a","pages":[{"id":"p","name":"p","frames":[{"file":"../index.html"}]}]}',
      ),
    )
    expect(() => unpackCapeArchive(writeZip(entries))).toThrow(/Unsafe ZIP path/)
  })
  it.each([constants.Z_FIXED, constants.Z_DEFAULT_STRATEGY])(
    'decodes independently compressed RFC 1951 streams (%d)',
    (strategy) => {
      const raw = new TextEncoder().encode('abcde Lorem ipsum 0123456789'.repeat(5000))
      const original = writeZip(new Map([['a', raw]]))
      expect(readZip(original).get('a')).toEqual(raw)
      const deflated = deflateRawSync(raw, { strategy })
      const zip = Buffer.concat([original.slice(0, 31), deflated, original.slice(-69)])
      const central = 31 + deflated.length
      zip.writeUInt32LE(deflated.length, 18)
      zip.writeUInt32LE(deflated.length, central + 20)
      zip.writeUInt32LE(central, zip.length - 6)
      expect(readZip(zip).get('a')).toEqual(raw)
    },
  )
  const loader = fileURLToPath(new URL('../../../../tomo/scripts/node-alias-loader.mjs', import.meta.url))
  it.skipIf(!existsSync(loader))(
    'imports with the sibling Tomo reader and local write_html implementation',
    () => {
      const payload = buildCapeMcpPayload({ target: 'tomo', frame: render(), tokens })
      const source = [
        "import {readFileSync} from 'node:fs'",
        "import {unpackCapeArchive} from '@document/cape'",
        "import {mutateExternalWriteHtml} from '@mcp/external-dom'",
        "import {validateTokenCollection} from '@document/tokens'",
        "const {bytes,plan}=JSON.parse(readFileSync(0,'utf8'))",
        "const result=unpackCapeArchive(Buffer.from(bytes,'base64'))",
        'const frame=result.snapshot.project.pages[0].frames[0]',
        'const updated=mutateExternalWriteHtml(frame.source,plan.writeFrame.html,plan.writeFrame)',
        'console.log(JSON.stringify({w:frame.w,h:frame.h,preview:result.previews.save.length,html:updated.html,valid:validateTokenCollection(plan.setTokens.collection).ok}))',
      ].join('\n')
      const result = execFileSync(
        process.execPath,
        ['--import', loader, '--input-type=module', '-e', source],
        {
          encoding: 'utf8',
          input: JSON.stringify({ bytes: Buffer.from(archive()).toString('base64'), plan: payload }),
        },
      )
      expect(JSON.parse(result)).toMatchObject({
        w: 480,
        h: 300,
        preview: png.length,
        html: payload.writeFrame.html,
        valid: true,
      })
    },
  )
})

it('keeps the dark glass noise local in SSR styles and standalone frames', () => {
  const frame = renderComponentToCapeFrame(
    createElement('div', { 'data-name': 'Glass', style: { background: GLASS_DEFAULT_STAGE.dark } }),
    { component: 'Glass', title: 'Glass', stageBackground: GLASS_DEFAULT_STAGE.dark, tokens },
  )
  expect(frame.audit.ok).toBe(true)
  expect(frame.html).not.toMatch(/https?:\/\//)
  expect(frame.html).toContain('data:image/svg+xml,')
})

describe('native .tomo archive format', () => {
  it('packs and unpacks .tomo with tomo.json and auto-detects both formats', () => {
    const frame = render()
    const tomoBytes = packTomoArchive({
      name: '原生项目',
      tokens,
      coverPng: png,
      pages: [{ id: 'p1', name: 'Page 1', frames: [{ ...frame, name: frame.title, previewPng: png }] }],
    })
    const entries = readZip(tomoBytes)
    expect(entries.has('tomo.json')).toBe(true)
    expect(entries.has('cape.json')).toBe(false)
    expect(JSON.parse(new TextDecoder().decode(entries.get('tomo.json')!))).toEqual({
      format: 1,
      app: 'Tomo',
    })

    const tomo = unpackTomoArchive(tomoBytes)
    expect(tomo.tomoMeta).toEqual({ format: 1, app: 'Tomo' })
    expect(tomo.project.name).toBe('原生项目')
    expect(unpackDesignArchive(tomoBytes).format).toBe('tomo')
    expect(unpackDesignArchive(archive()).format).toBe('cape')
    expect(() => unpackCapeArchive(tomoBytes)).toThrow(/Missing Cape entry: cape\.json/)
    expect(() => unpackTomoArchive(archive())).toThrow(/Missing Tomo entry: tomo\.json/)
  })

  it('validates dual manifests and rejects missing or unsupported manifests', () => {
    const entries = readZip(archive())
    entries.set('tomo.json', new TextEncoder().encode(JSON.stringify({ format: 1, app: 'Tomo' })))
    expect(unpackDesignArchive(writeZip(entries)).format).toBe('tomo')

    entries.set('cape.json', new TextEncoder().encode(JSON.stringify({ format: 99 })))
    expect(() => unpackDesignArchive(writeZip(entries))).toThrow(/Unsupported Cape format/)

    entries.delete('tomo.json')
    entries.delete('cape.json')
    expect(() => unpackDesignArchive(writeZip(entries))).toThrow(/Missing archive manifest/)
  })
})
