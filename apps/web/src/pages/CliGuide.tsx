import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ChevronDown, Download } from 'lucide-react'
import { CodeBlock, CopyButton } from '@tomo-design/ui'
import { useCliRelease } from '../cli-release'
import { brandCatalog } from '../brand-catalog'
import { useLanguage } from '../locale'
import { TomoAvatar, TomoIllustration, TomoLogo } from '../components/brand'

export function CliGuide() {
  const { t } = useLanguage()
  const { version, downloads, macNotice } = useCliRelease()
  const [selection, setSelection] = useState('darwin-arm64')
  const target = downloads.find((d) => d.os + '-' + d.arch === selection) ?? downloads[0]
  const { os, arch, href, filename, bytes, sha256 } = target
  const executable = os === 'windows' ? '.\\tomo-ui.exe' : './tomo-ui'
  const shell = os === 'windows' ? 'PowerShell' : t('终端', 'Terminal')
  const checksum = {
    darwin: 'shasum -a 256 ',
    linux: 'sha256sum ',
    windows: 'Get-FileHash -Algorithm SHA256 ',
  }
  const commands = (...args: string[]) => args.map((args) => executable + ' ' + args).join('\n')

  return (
    <>
      <p>
        {t(
          'Tomo UI CLI 是用 Go 编写的单文件工具。解压后即可离线获取品牌素材、组件、Blocks 和模板源码，导出 ',
          'Tomo UI CLI is a standalone Go executable. Unzip it to get brand assets and the source for components, blocks and templates offline. You can also export the ',
        )}
        <Link to="/workbench">{t('Tomo 工作台', 'Tomo workbench')}</Link>
        {t(' 的 .tomo 设计稿，或打包自己的改进供维护者审核。', ' as a .tomo file or package your changes for review.')}
      </p>
      <section className="cli-release" aria-label={t('下载 Tomo UI CLI', 'Download Tomo UI CLI')}>
        <div className="between wrap-row">
          <strong>Tomo UI CLI · v{version}</strong>
          <small className="muted">ZIP · {(bytes / 1024 / 1024).toFixed(2)} MiB</small>
        </div>
        <div className="cli-target">
          <label>
            <select
              aria-label={t('选择下载平台', 'Select download platform')}
              value={os + '-' + arch}
              onChange={(event) => setSelection(event.target.value)}
            >
              {downloads.map((d) => (
                <option key={d.path} value={d.os + '-' + d.arch}>
                  {d.platform}
                </option>
              ))}
            </select>
            <ChevronDown size={16} aria-hidden />
          </label>
          <a className="cli-download" href={href} download={filename}>
            <Download size={17} aria-hidden /> {t('下载 ZIP', 'Download ZIP')}
          </a>
        </div>
        <div className="cli-checksum" aria-live="polite">
          <span>SHA-256</span>
          <code>{sha256}</code>
          <CopyButton text={sha256} size="sm" aria-label={t('复制 SHA-256', 'Copy SHA-256')} />
        </div>
        {os === 'darwin' && <p>{macNotice}</p>}
      </section>
      <h2>{t('核对下载文件', 'Verify the download')}</h2>
      <p>{t('在下载目录中运行校验命令。确认输出与上方的 SHA-256 一致，再解压 ZIP。', 'Run this command in the download folder. Check that the result matches the SHA-256 above before unzipping the file.')}</p>
      <CodeBlock language={shell} code={checksum[os] + filename} />
      <h2>{t('使用 Tomo IP 素材与组件', 'Use Tomo brand assets and components')}</h2>
      <p>
        {t(
          '选择一个包即可。角色和助手示例都包含完整素材，支持独立接入 React 19 + Vite 项目。在解压目录运行 ',
          'Choose one kit. Friends and Assistant each include all assets and work in a standalone React 19 + Vite project. Run ',
        )}
        <code>{commands('list --kind brand')}</code>
        {t(' 可查看清单。也可通过 ', ' in the extracted folder to list the kits. You can also use ')}
        <Link to="/docs/ai">MCP</Link>
        {t(' 获取单张图片或组件源码。', ' to fetch individual images or source files.')}
      </p>
      <ul className="cli-kits">
        {brandCatalog.map(({ slug, name, description, descriptionEn }) => {
          const command = commands('add ' + slug)
          return (
            <li key={slug}>
              {slug === 'tomo-brand' ? <TomoLogo mark alt="" /> : slug === 'tomo-friends'
                ? <TomoAvatar friend="designer" size={48} alt="" />
                : <TomoIllustration scene="agent" width={56} alt="" />}
              <div>
                <strong>{name}</strong>
                {slug !== 'tomo-brand' && <Link to={slug === 'tomo-friends' ? '/friends' : '/assistant'}>{t('预览', 'Preview')}</Link>}
                <p>{t(description, descriptionEn)}</p>
                <div className="row">
                  <code>{command}</code>
                  <CopyButton text={command} size="sm" aria-label={t('复制 ' + name + ' 命令', 'Copy ' + name + ' command')} />
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      <p>
        {t('只取图片可直接复制 ', 'Copy the WebP and SVG files from ')}<code>assets/</code>
        {t(
          ' 下的 WebP 和 SVG。使用 React 时保留目录结构，将整个包放在示例文件旁。图片组件只依赖 React。',
          ' if you only need images. To use the components, keep the folder structure intact and place the kit next to the example file. React is the only dependency for the image components.',
        )}
      </p>
      <CodeBlock language="App.tsx" code={`import { TomoLogo, TomoAvatar, TomoIllustration } from './tomo-brand'

export default function App() {
  return <>
    <TomoLogo mode="light" />
    <TomoAvatar friend="designer" size={48} />
    <TomoIllustration scene="designer" width={240} />
  </>
}`} />
      <p>
        {t('要让头像和大图同步切换，从 ', 'To switch both images together, pick a character from ')}
        <code>friends</code>{t(' 中选取角色，将 ', ' and pass ')}
        <code>friend.id</code>{t(' 传给头像，将 ', ' to the avatar and ')}
        <code>friend.scene</code>{t(' 传给插画。', ' to the illustration.')}
      </p>
      <p>
        {t('完整场景可从 ', 'For a complete example, use the default export from ')}
        <code>tomo-friends/TomoFriends.tsx</code>{t(' 或 ', ' or ')}<code>tomo-assistant/TomoAssistant.tsx</code>
        {t(
          ' 默认导入。按包内 Markdown 说明补齐公开依赖即可。示例已带样式和所需的 Tomo 源码，助手仅演示本地交互。',
          '. Install the public dependencies listed in the included Markdown guide. Each kit includes its styles and Tomo source. The assistant demo runs locally.',
        )}
      </p>
      <h2>{t('查找组件并复制源码', 'Find components and copy source files')}</h2>
      <p>
        {t('在解压后的目录运行以下命令。', 'Run these commands in the extracted folder. ')}
        <code>show</code>{t(' 会列出依赖、包版本、更新时间和修订号。', ' lists dependencies, package version, update time and revision. ')}
        <code>add</code>{t(' 把源码和本地辅助文件写入新目录。同名目录已存在时，命令会停止。', ' writes source and helper files to a new folder and stops if that folder already exists.')}
      </p>
      <CodeBlock
        language={shell}
        code={commands(
          '--version',
          t('search 审批 --kind block', 'search approval --kind block'),
          'show approval-request',
          'add approval-request --out approval-demo',
          'list --kind component --json',
        )}
      />
      <p>
        {t('在已有的 ', 'Import the files into your ')}
        <Link to="/docs/installation">{t('Tomo UI 项目', 'Tomo UI project')}</Link>
        {t(
          ' 中引入源码，按依赖清单配置环境。升级时下载新版 CLI，对比修订号后再合并需要的改动。CLI 不会自动改写你的项目。',
          ' and install the listed dependencies. To upgrade, download the new CLI, compare revisions and merge the changes you need. The CLI never updates your project automatically.',
        )}
      </p>
      <h2>{t('导出 .tomo 设计稿', 'Export a .tomo design')}</h2>
      <p>
        {t('运行以下命令生成 ', 'Run the command below to create ')}
        <code>Tomo-Workbench.tomo</code>
        {t('。在 Tomo 中打开即可编辑 5 页、8 张画板和 36 个设计变量。', '. Open it in Tomo to edit 5 pages, 8 frames and 36 design tokens.')}
      </p>
      <CodeBlock language={shell} code={commands('workbench')} />
      <h2>{t('贡献组件、Blocks 和设计稿', 'Contribute components, blocks and designs')}</h2>
      <p>
        {t('先用 ', 'Use ')}<code>check</code>{t(' 静态检查单个文件，再用 ', ' to inspect a single file, then ')}
        <code>pack</code>{t(
          ' 将原文件、清单和校验值打包成 ZIP。TSX 文件可按 component、block 或 template 提交，设计稿请使用 .tomo 格式。',
          ' to create a ZIP containing the original file, manifest and checksum. Submit TSX as a component, block or template. Use .tomo for designs.',
        )}
      </p>
      <CodeBlock
        language={shell}
        code={commands(
          'check tomo Tomo-Workbench.tomo',
          'pack tomo Tomo-Workbench.tomo --out review.zip',
          'check block MyBlock.tsx',
          'pack block MyBlock.tsx --name my-block',
        )}
      />
      <p>
        {t('多个组件共用一个源码文件时，用 ', 'When several components share a source file, use ')}
        <code>--name</code>{t(' 指定条目。运行 ', ' to identify yours. After running ')}
        <code>{executable} add button</code>
        {t(
          ' 后，可修改 Actions.tsx 中的 Button，打包整个文件并在提交说明中注明改动范围。',
          ', edit Button in Actions.tsx, package the entire file and describe your changes in the submission.',
        )}
      </p>
      <CodeBlock
        language={shell}
        code={commands('pack component button/ui/primitives/Actions.tsx --name button')}
      />
      <p>{t('静态检查不会执行源文件。打包前请移除私有数据和凭据，并确认素材可以分享。', 'Static checks never execute the source. Remove private data and credentials and check that you can share all assets before packaging.')}</p>
      <h2>{t('交给维护者审核', 'Submit for review')}</h2>
      <p>
        <Link to="/contributions">{t('查看贡献看板', 'View contributions')}</Link>
        {t('，了解最近的提交和 PR。', ' to see recent commits and pull requests.')}
      </p>
      <p>
        {t('按 ', 'Follow the ')}
        <a href="https://github.com/tomo-design-team/ui/blob/main/CONTRIBUTING.md">
          {t('Tomo UI 贡献指南', 'Tomo UI contribution guide')}
        </a>
        {t(
          ' 准备一个 PR，说明可复用的场景、依赖、使用示例和验证结果。多文件组件请一起提交相关源码和测试。CLI 不会上传文件。',
          ' to prepare one PR with a use case, dependencies, an example and verification results. Include related source files and tests for multi-file components. The CLI never uploads files.',
        )}
      </p>
      <p>
        {t('使用 Agent 时，调用 ', 'With an agent, call ')}
        <code>{'get_skill({"topic":"contribute"})'}</code>
        {t(' 准备本地补丁和 PR 草稿，检查差异和截图后再授权提交。', ' to prepare a local patch and PR draft. Review the diff and screenshots before authorizing submission.')}
      </p>
    </>
  )
}
