import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  buildRegistryArtifacts,
  validateRegistryIndex,
  validateRegistryItem,
  type RegistryIndex,
  type RegistryItem,
} from '@tomo-design/registry'
import type { AppearanceConfig, TokenCollection } from '@tomo-design/tokens/types'

export type CapePreview = NonNullable<RegistryItem['x-tomo']['preview']>
export interface McpCatalogEntry {
  item: RegistryItem
  /** Provided by the host. Registry source code is treated strictly as text. */
  render?: (appearance: AppearanceConfig, props: Record<string, unknown>) => CapePreview
  preview?: CapePreview
}
export interface McpCatalog {
  index: RegistryIndex
  entries: McpCatalogEntry[]
  baseCss?: string
  tokens?: TokenCollection
  render?: (item: RegistryItem, appearance: AppearanceConfig) => CapePreview
}

// A single self-contained example for a fresh checkout with no built registry.
function example() {
  return buildRegistryArtifacts([
    {
      title: 'Example button',
      description: 'A minimal action button for testing the MCP connection.',
      meta: {
        slug: 'example-button',
        kind: 'component',
        category: 'Actions',
        looks: ['standard', 'glass', 'studio'],
        capeSupported: true,
        defaultSize: { width: 320, height: 160 },
        keywords: ['action', 'save'],
      },
      files: [
        {
          path: 'example-button.tsx',
          type: 'registry:ui',
          content: 'export function ExampleButton() { return <button data-name="Save">Save</button> }',
        },
      ],
    },
  ])
}
export function createDefaultRegistryIndex(): RegistryIndex {
  return example().index
}
export function createDefaultCatalog(): McpCatalog {
  const { index, items } = example()
  const item = items['example-button']
  return {
    index,
    entries: [
      {
        item,
        render: (appearance) => ({
          fragmentHtml: '<button data-name="Save">Save</button>',
          css:
            'body{display:grid;place-items:center;color-scheme:' +
            appearance.mode +
            ';background:Canvas}button{background:var(--action);color:white;border:0;border-radius:8px;padding:10px 18px}',
          tokens: {
            activeThemeId: 'default',
            themes: [{ id: 'default', name: 'Default' }],
            tokens: [{ id: 'action', name: 'action', value: '#5344bf', type: 'color' }],
          },
        }),
      },
    ],
  }
}

function readJson(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
    throw error
  }
}
export function loadCatalogFromRegistryDir(registryDir: string): McpCatalog {
  const data = readJson(join(registryDir, 'registry.json'))
  if (data === undefined) return createDefaultCatalog()
  const index = validateRegistryIndex(data)
  const entries = index.items.map((summary) => {
    const source = readJson(join(registryDir, 'r', summary.name + '.json'))
    const item = validateRegistryItem(source === undefined ? { files: [], ...summary } : source)
    if (item.name !== summary.name || item['x-tomo'].kind !== summary['x-tomo'].kind)
      throw new Error('Registry item does not match index')
    return { item, preview: item['x-tomo'].preview }
  })
  return { index, entries }
}
