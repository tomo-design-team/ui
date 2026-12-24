import { Link, useParams } from '@tanstack/react-router'
import { CodeBlock, Collapsible, Table, useTomoAppearance } from '@tomo-design/ui'
import {
  ACCENT_PRESETS,
  BACKDROP_PRESETS,
  CONTRAST_PRESETS,
  FONT_PRESETS,
  LOOK_PRESETS,
  MAX_GLASS_TRANSPARENCY,
  MOTION_PRESETS,
  RADIUS_PRESETS,
  SIZE_PRESETS,
  generateThemeCss,
  recommendedGlassTransparency,
} from '@tomo-design/tokens'
import { labels, presetZh } from '../components/AppearancePopover'
import { docs } from '../catalog'
import { useLanguage } from '../locale'
import { Missing } from '../components/Shell'
import { MobileGuide } from './MobileGuide'
import { CliGuide } from './CliGuide'

function Introduction() {
  const { t } = useLanguage()
  return (
    <>
      <p>
        {t(
          '用 Tomo UI 的 React 组件搭建 AI 应用。你可以用区块组合业务流程，用模板搭建完整页面，再导出 .tomo 设计稿继续编辑。',
          'Build AI apps with Tomo UI’s React components. Combine interactions into blocks, use templates for entire pages and export editable .tomo designs.',
        )}
      </p>
      <h2>{t('一套源码，五种用法', 'Five ways to use Tomo UI')}</h2>
      <Table
        headers={[t('入口', 'Tool'), t('适合的工作', 'What you can do')]}
        rows={[
          ['React Package', t('从 @tomo-design/ui、blocks 或 templates 引入组件。', 'Import components from @tomo-design/ui, @tomo-design/blocks or @tomo-design/templates.')],
          ['shadcn Registry', t('通过 /r/{slug}.json 将源码加入项目。', 'Add source files to your project via /r/{slug}.json.')],
          [<Link to="/docs/tomo">.tomo</Link>, t('将设计变量和可编辑图层保存到同一份设计稿中。', 'Save design tokens and editable layers together in a single file.')],
          [<Link to="/docs/ai">MCP / Skill</Link>, t('让 AI 检索组件、读取品牌素材或生成画板。', 'Let an AI assistant find components, retrieve brand assets or generate frames.')],
          [<Link to="/docs/cli">Go CLI</Link>, t('离线查找组件、复制源码、导出工作台或打包贡献。', 'Find components, copy source files, export the workbench or package a contribution offline.')],
        ]}
      />
      <p>
        {t('从 ', 'Start with ')}<Link to="/components/button">Button</Link>
        {t(' 开始，或在', ' or compare all three looks in the ')}
        <Link to="/playground">{t('实验室', 'Playground')}</Link>{t('对照三种外观。', '.')}
      </p>
    </>
  )
}
function Installation() {
  const { t } = useLanguage()
  const registryBase = new URL(import.meta.env.BASE_URL, window.location.href).toString().replace(/\/$/, '')
  return (
    <>
      <p>{t(
        '以下示例用于已链接 Tomo UI 工作区包的 React 19 项目，构建工具需要支持 Tailwind CSS v4。',
        'This example uses React 19 with linked Tomo UI workspace packages and a build tool that supports Tailwind CSS v4.',
      )}</p>
      <h2>1. {t('安装依赖', 'Install dependencies')}</h2>
      <CodeBlock
        language={t('工作区 · pnpm', 'Workspace · pnpm')}
        code={
          'pnpm add react@19 react-dom@19 @tomo-design/ui@workspace:* @tomo-design/tokens@workspace:*\npnpm add -D tailwindcss@4 @tailwindcss/vite@4'
        }
      />
      <h2>2. {t('配置样式入口', 'Set up your stylesheet')}</h2>
      <p>
        {t(
          '在 Vite 插件数组中加入来自 @tailwindcss/vite 的 tailwindcss()。下例以 apps/web/src/styles/app.css 为起点，@source 路径相对于这个文件。',
          'Add tailwindcss() from @tailwindcss/vite to the Vite plugins array. The @source paths below are relative to apps/web/src/styles/app.css.',
        )}
      </p>
      <CodeBlock
        language="app.css"
        code={
          '@import "tailwindcss";\n@import "@tomo-design/tokens/styles/tomo-ui.css";\n@source "../../../../packages/ui/src";\n@source "../../../../packages/blocks/src";\n@source "../../../../packages/templates/src";'
        }
      />
      <h2>3. {t('挂载外观上下文', 'Wrap your app in TomoProvider')}</h2>
      <CodeBlock
        language="App.tsx"
        code={
          'import "./styles/app.css"\nimport { TomoProvider, TomoStage, Button } from "@tomo-design/ui"\n\nexport function App() {\n  return (\n    <TomoProvider target="document" persist>\n      <TomoStage><Button>保存更改</Button></TomoStage>\n    </TomoProvider>\n  )\n}'
        }
      />
      <h2>{t('按需复制源码', 'Copy individual components')}</h2>
      <p>
        {t('下载 ', 'Download the ')}<Link to="/docs/cli">Go CLI</Link>
        {t(' 后即可离线复制源码。使用 shadcn 时，可以直接传入 Registry 地址。', ' to copy source files offline. With shadcn, pass the registry URL directly.')}
      </p>
      <CodeBlock language="CLI" code={'npx shadcn@latest add ' + registryBase + '/r/button.json'} />
    </>
  )
}
function Theming() {
  const { t } = useLanguage()
  const { appearance } = useTomoAppearance()
  const options = (items: readonly { name: string }[]) =>
    items.map(({ name }) => t(presetZh[name] ?? name, name)).join(' · ')
  return (
    <>
      <p>
        {t(
          'Standard 用细线区分层级，Glass 让背景透过磨砂表面，Studio 将无边框面板放在灰色画布上。三者均支持浅色与深色模式。',
          'Standard uses thin borders, Glass shows the backdrop through frosted surfaces, and Studio places borderless panels on a gray canvas. Each look supports light and dark modes.',
        )}
      </p>
      <p>
        {t(
          '打开右下角的调色盘，在「主题」「玻璃」「细节」中调整全站外观。下方 CSS 会同步更新，刷新后仍保留你的选择。',
          'Open the bottom-right palette to adjust Theme, Glass and Details across the site. The CSS below updates immediately, and your preferences persist on reload.',
        )}
      </p>
      <h2>{t('九维外观', 'Nine appearance settings')}</h2>
      <Table
        headers={[t('维度', 'Setting'), t('可选值', 'Options')]}
        rows={[
          [t(...labels.look), options(LOOK_PRESETS)],
          [t(...labels.mode), options([{ name: 'Light' }, { name: 'Dark' }])],
          [t(...labels.accent), options(ACCENT_PRESETS)],
          [t(...labels.backdrop), options(BACKDROP_PRESETS)],
          [t(...labels.size), options(SIZE_PRESETS)],
          [t(...labels.radius), options(RADIUS_PRESETS)],
          [t(...labels.font), options(FONT_PRESETS)],
          [t(...labels.contrast), options(CONTRAST_PRESETS)],
          [t(...labels.motion), options(MOTION_PRESETS)],
        ]}
      />
      <p>{t(
        `Glass 表面透明度可调至 0%–${MAX_GLASS_TRANSPARENCY}%。数值越高，越能看见背景。浅色建议 ${recommendedGlassTransparency('light')}%，深色建议 ${recommendedGlassTransparency('dark')}%。点击建议值后，透明度会随模式和对比度自动调整。`,
        `Glass surface transparency ranges from 0% to ${MAX_GLASS_TRANSPARENCY}%. Higher values reveal more of the backdrop. We suggest ${recommendedGlassTransparency('light')}% in light mode and ${recommendedGlassTransparency('dark')}% in dark mode. Select the suggested value to follow mode and contrast changes automatically.`,
      )}</p>
      <p>{t(
        '启用「不透明」、系统减少透明度或切换到 Standard 和 Studio 时，表面保持实色。返回 Glass 后会恢复之前的选择。',
        'Opaque, reduced transparency in system settings, Standard and Studio keep surfaces solid. Glass remembers your previous choice.',
      )}</p>
      <CodeBlock language={t('当前主题 · CSS', 'Current theme · CSS')} code={generateThemeCss(appearance)} />
    </>
  )
}
function TomoDesigns() {
  const { t } = useLanguage()
  return (
    <>
      <p>
        <Link to="/workbench">{t('打开 Tomo 工作台', 'Open the Tomo workbench')}</Link>
        {t(
          '，预览项目库、深浅色编辑器、字体选择、批注与设置，下载完整的 .tomo 设计稿。',
          ' to explore the project library, light and dark editors, font picker, comments and settings. Download the entire project as a .tomo file.',
        )}
      </p>
      <p>
        {t(
          '在组件、区块或模板详情页选择「导出 .tomo」，再用 Tomo 打开文件。每张画板都保留独立 HTML、内嵌样式和 data-name 属性。导出前会自动检查脚本与外链。',
          'Choose “Export .tomo” on a component, block or template page, then open the file in Tomo. Each frame keeps its own HTML, inline styles and data-name attributes. The exporter checks for scripts and external links.',
        )}
      </p>
      <CodeBlock
        language={t('.tomo 文件结构', 'Inside a .tomo file')}
        code={`tomo.json
project.json
tokens.json
page-1/frame-1/index.html
page-1/frame-2/index.html  # ${t('模板的移动版', 'Mobile view of a template')}`}
      />
      <h2>{t('校验 Token', 'Validate tokens')}</h2>
      <p>
        {t(
          'validateTokenCollection 会检查主题和 Token 的 ID、名称、类型与引用。主题覆盖必须指向已有主题，别名不能缺失或循环，值不能包含外部 URL、可执行表达式或额外 CSS 声明。',
          'validateTokenCollection checks theme and token IDs, names, types and references. Overrides must target existing themes. Aliases must resolve without cycles. Values cannot include external URLs, executable expressions or additional CSS declarations.',
        )}
      </p>
      <h2>{t('通过 MCP 写入', 'Write frames with MCP')}</h2>
      <p>
        {t(
          '启用 Tomo 的 MCP 服务并打开目标项目。在详情页的「.tomo 设计稿」区域点击「复制 MCP」。核对画板 ID、版本和现有主题，合并设计变量后依次调用 set_tokens 和 write_html。',
          'Enable the Tomo MCP server and open your project. In the “.tomo designs” section on a detail page, choose “Copy MCP”. Check the frame ID, revision and existing themes. Merge the design tokens, then call set_tokens followed by write_html.',
        )}
      </p>
      <Collapsible trigger={t('离线导出并检查工作台', 'Export and check the workbench offline')}>
        <p>
          {t('下载 ', 'Download the ')}<Link to="/docs/cli">Go CLI</Link>
          {t('，解压后在该目录运行以下命令。', ' and extract it, then run these commands in the same directory.')}
        </p>
        <CodeBlock
          language="macOS / Linux"
          code={`./tomo-ui workbench --out Tomo-Workbench.tomo
./tomo-ui check tomo Tomo-Workbench.tomo`}
        />
      </Collapsible>
    </>
  )
}
function Ai() {
  const { t } = useLanguage()
  const tools = [
    ['search_components', t('按关键词、类型与外观搜索组件或品牌包', 'Search by keyword, kind or look, including brand kits')],
    ['get_component', t('读取基础组件属性与源码', 'Read component props and source files')],
    ['get_block', t('读取业务区块与依赖', 'Inspect a block and its dependencies')],
    ['get_template', t('读取页面模板与组成区块', 'Read a template and the blocks it uses')],
    ['get_brand', t('获取品牌包清单，按路径读取图片或组件源码', 'List brand kit files or fetch an image or source file by path')],
    ['install_command', t('生成品牌包 CLI 命令或 shadcn 命令，由你决定是否执行', 'Get a Tomo CLI or shadcn command to review and run yourself')],
    ['match_screen', t('用自然语言描述页面，匹配清单条目', 'Describe a screen to find matching items')],
    ['get_skill', t('读取完整使用指南或单个章节', 'Read the full skill or one topic')],
    ['export_tomo_archive', t('使用带有预览或渲染器的条目创建并校验本地 .tomo 设计稿', 'Create and verify a local .tomo design from entries with a preview or renderer')],
  ]
  return (
    <>
      <p>
        {t('在 Tomo UI 仓库根目录运行 ', 'From the Tomo UI repository root, run ')}
        <code>pnpm install</code>{t(' 和 ', ' and ')}<code>pnpm build</code>
        {t(
          '，生成工作区包、Registry 和 CLI 品牌资源。把以下本地 stdio 服务加入客户端配置，替换为仓库的绝对路径，再重启服务。',
          ' to build the workspace packages, registry and CLI brand assets. Add this local stdio server to your client, substitute the absolute path to your checkout, then restart the server.',
        )}
      </p>
      <CodeBlock
        language={t('Claude Code / Cursor / T3 Code · MCP 配置', 'Claude Code / Cursor / T3 Code · MCP config')}
        code={JSON.stringify(
          {
            mcpServers: {
              'tomo-ui': { command: 'node', args: ['/path/to/tomo-ui/packages/mcp/bin/tomo-ui-mcp.js'] },
            },
          },
          null,
          2,
        )}
      />
      <CodeBlock
        language="Codex · config.toml"
        code={
          '[mcp_servers.tomo-ui]\ncommand = "node"\nargs = ["/path/to/tomo-ui/packages/mcp/bin/tomo-ui-mcp.js"]'
        }
      />
      <h2>{t('获取 Tomo 品牌素材与组件', 'Get Tomo brand assets and components')}</h2>
      <p>
        {t(
          '先列出品牌包，再读取清单。tomo-brand 提供图片和 React 组件，tomo-friends 和 tomo-assistant 还包含完整场景。用清单中的相对路径获取单个文件，源码以 UTF-8 返回，图片附带 MIME 类型和 Base64 数据。',
          'List the kits, then inspect a manifest. tomo-brand includes images and React components. tomo-friends and tomo-assistant add complete examples. Request a file by its relative path in the manifest. Source files use UTF-8, and images include a MIME type and Base64 data.',
        )}
      </p>
      <CodeBlock
        language={t('MCP 工具调用示例', 'Example MCP calls')}
        code={`get_skill({"topic":"brand"})
search_components({"query":"","kind":"brand"})
get_brand({"slug":"tomo-brand"})
get_brand({"slug":"tomo-brand","path":"components/brand-kit.tsx"})
get_brand({"slug":"tomo-brand","path":"assets/02-designer.webp"})
get_brand({"slug":"tomo-brand","path":"assets/Designer.webp"})
install_command({"slug":"tomo-brand"})`}
      />
      <p>
        {t('需要完整目录时，下载 ', 'For the whole kit, download the ')}
        <Link to="/docs/cli">Go CLI</Link>
        {t('，检查并运行返回的命令 ', ', then review and run the returned command ')}
        <code>./tomo-ui add tomo-brand</code>{t('。', '.')}
      </p>
      <h2>{t('MCP 工具', 'MCP tools')}</h2>
      <Table
        headers={[t('工具', 'Tool'), t('用途', 'Purpose')]}
        rows={tools.map(([name, desc]) => [<code>{name}</code>, desc])}
      />
      <h2>Agent Skill</h2>
      <p>
        {t('下载 ', 'Download ')}
        <a href={import.meta.env.BASE_URL + 'SKILL.md'} download="SKILL.md">SKILL.md</a>
        {t(' 或查看 ', ' or browse the ')}
        <a href={import.meta.env.BASE_URL + 'llms.txt'}>llms.txt</a>
        {t(' 索引。通过 get_skill 读取 core，再按需选择 brand、theming、glass、', ' index. Use get_skill for core, then choose brand, theming, glass, ')}
        <Link to="/docs/mobile">mobile</Link>{t('、tomo-sync、', ', tomo-sync, ')}
        <Link to="/docs/cli">contribute</Link>{t(' 或 verify。', ' or verify as needed.')}
      </p>
      <CodeBlock
        language="Prompt"
        code={t(
          '用 match_screen 查找适合审核 AI 变更的区块。\n用 get_block 读取示例和源码，参考 get_skill 的 glass 章节，\n生成支持浅色与深色的 React 19 界面。',
          'Use match_screen to find a block for reviewing AI changes.\nRead its example and source with get_block. Follow the glass topic\nfrom get_skill to build a React 19 UI for light and dark modes.',
        )}
      />
    </>
  )
}
const pages = [Introduction, Installation, Theming, MobileGuide, TomoDesigns, Ai, CliGuide]
export function DocsPage() {
  const { t } = useLanguage()
  const { slug = 'introduction' } = useParams({ strict: false })
  const index = docs.findIndex((d) => d.slug === slug),
    Content = pages[index],
    next = docs[index + 1]
  if (!Content) return <Missing />
  return (
    <div className="wrap page split">
      <aside className="sidebar">
        <div className="eyebrow">{t('文档', 'Docs')}</div>
        <nav aria-label={t('文档目录', 'Documentation')}>
          {docs.map((d) => (
            <Link key={d.slug} aria-current={d.slug === slug ? 'page' : undefined} to={'/docs/' + d.slug}>
              {t(d.name, d.nameEn)}
            </Link>
          ))}
        </nav>
      </aside>
      <article className="prose">
        <h1>{t(docs[index].name, docs[index].nameEn)}</h1>
        <Content />
        {next && (
          <Link className="next" to={'/docs/' + next.slug}>
            {t(next.name, next.nameEn)} →
          </Link>
        )}
      </article>
    </div>
  )
}
