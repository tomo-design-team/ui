import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { fileURLToPath } from 'node:url'
import { loadCatalogFromRegistryDir, type McpCatalog } from './catalog.js'
import { createToolHandlers, toolSchemas, type ToolName } from './tools.js'

export const MCP_VERSION = '0.4.0'
const descriptions: Record<ToolName, string> = {
  search_components:
    'Search by keyword, kind, category or look. Use kind "brand" with an empty query for Tomo IP bundles.',
  get_component: 'Read component metadata and optionally its source files.',
  get_block: 'Read block metadata and optionally its source files.',
  get_template: 'Read template metadata and optionally its source files.',
  get_brand:
    'List files, dependencies and revision of a Tomo IP bundle. Set path to an exact listed path for one source file or an original SVG/WebP image.',
  install_command:
    'Generate a Go CLI command for brand bundles or a shadcn command for registry entries, without executing it.',
  match_screen: 'Rank catalog items for a natural-language screen description.',
  get_skill: 'Read the Tomo UI agent guide or a specific section.',
  render_cape_frame: 'Return audited HTML, CSS and a token patch. Set target to "tomo" for a Tomo write plan.',
  export_tomo_archive:
    'Create a new .tomo design archive and verify it from disk. Supply named pages with frames or one frame per page.',
  export_cape_archive:
    'Compatibility export for .cape files. Use export_tomo_archive for native .tomo designs.',
}
export function createTomoUiMcpServer(
  catalog: McpCatalog = loadCatalogFromRegistryDir(
    fileURLToPath(new URL('../../../apps/web/public/', import.meta.url)),
  ),
) {
  const server = new McpServer({ name: 'tomo-ui', version: MCP_VERSION })
  const handlers = createToolHandlers(catalog)
  for (const name of Object.keys(toolSchemas) as ToolName[]) {
    // The same schema validates SDK calls and direct handler calls.
    const run = handlers[name] as (input: unknown) => ReturnType<(typeof handlers)[ToolName]>
    server.tool(name, descriptions[name], toolSchemas[name].shape, async (args: unknown) => {
      try {
        const result = await run(args)
        if (typeof result === 'object' && 'encoding' in result && result.encoding === 'base64')
          return { content: [{ type: 'image' as const, mimeType: result.mimeType, data: result.content }] }
        return {
          content: [
            { type: 'text' as const, text: typeof result === 'string' ? result : JSON.stringify(result) },
          ],
        }
      } catch (error) {
        return {
          isError: true,
          content: [{ type: 'text' as const, text: error instanceof Error ? error.message : 'Tool failed' }],
        }
      }
    })
  }
  return server
}
export async function startStdioServer(registryDir?: string) {
  const server = createTomoUiMcpServer(registryDir ? loadCatalogFromRegistryDir(registryDir) : undefined)
  await server.connect(new StdioServerTransport())
}
