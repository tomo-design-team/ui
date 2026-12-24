import type { TokenCollection } from '@tomo-design/tokens/types'
import { assertSafeHtml } from './audit.js'
import { assertCapeTokens, tokenCssName } from './tokens.js'
import type { CapeMcpPayload, RenderedCapeFrame } from './types.js'

export interface CapePayloadOptions {
  target?: CapeMcpPayload['target']
  project?: string
  page?: string
  frame: Pick<RenderedCapeFrame, 'id' | 'title' | 'html' | 'width' | 'height'>
  tokens?: TokenCollection
  existingThemes?: string[]
}

export function buildCapeMcpPayload(options: CapePayloadOptions): CapeMcpPayload {
  return buildPayload({ ...options, target: options.target ?? 'cape' })
}

export function buildTomoMcpPayload(options: Omit<CapePayloadOptions, 'target'>): CapeMcpPayload {
  return buildPayload({ ...options, target: 'tomo' })
}

function buildPayload({
  target,
  project,
  page,
  frame,
  tokens,
  existingThemes = [],
}: CapePayloadOptions & { target: CapeMcpPayload['target'] }): CapeMcpPayload {
  assertSafeHtml(frame.html)
  const setTokens: CapeMcpPayload['setTokens'] = { tokens: {}, ...(project && { project }) }
  if (tokens) {
    assertCapeTokens(tokens)
    const references = new Map<string, string>()
    for (const { id, name } of tokens.tokens) {
      const css = tokenCssName(name)
      for (const ref of [id, name, css]) references.set(ref, css)
    }
    const alias = (value: string) =>
      value.replace(/\{([^{}]+)\}/g, (_, key: string) => 'var(' + references.get(key.trim()) + ')')
    for (const token of tokens.tokens) {
      const key = tokenCssName(token.name)
      setTokens.tokens[key] = alias(token.value)
      if (token.group) (setTokens.groups ??= {})[key] = token.group
    }
    for (const { id, name } of tokens.themes) {
      const values: Record<string, string> = {}
      for (const token of tokens.tokens)
        if (token.themes && Object.hasOwn(token.themes, id))
          values[tokenCssName(token.name)] = alias(token.themes[id])
      if (name === 'Default' && !Object.keys(values).length) continue
      ;(setTokens.themes ??= []).push(
        existingThemes.includes(name) || name === 'Default'
          ? { action: 'set', theme: name, values }
          : { action: 'add', name, values },
      )
    }
    if (target === 'tomo') setTokens.collection = tokens
  }
  const common = {
    frame: frame.title,
    width: frame.width,
    ...(project && { project }),
    ...(page && { page }),
  }
  return {
    target,
    setTokens,
    writeFrame:
      target === 'tomo'
        ? {
            ...common,
            tool: 'write_html',
            frameId: frame.id,
            viewportWidth: frame.width,
            minHeight: frame.height,
            html: frame.html.replace(/<meta\b[^>]*>/gi, ''),
          }
        : { ...common, tool: 'write_frame', html: frame.html },
  }
}
