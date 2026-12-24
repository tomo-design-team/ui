# Tomo UI

Multi-look React component system inspired by UI Stacks, built with Base UI, Tailwind CSS v4, Motion, and Lucide — featuring a single source of truth for React apps, Showcase website, shadcn-compatible Registry, editable `.tomo` designs, and AI MCP server.

**Website:** [tomo.kenvoai.com](https://tomo.kenvoai.com) · **License:** [MIT](LICENSE) · **Contributing:** [CONTRIBUTING.md](CONTRIBUTING.md)

## 贡献组件 · Contribute

在项目里改进了组件？先查找现有条目，再按[贡献指南](CONTRIBUTING.md)准备一个聚焦的 PR。可把下面这段话直接交给 Agent。

> 按 [Tomo UI 投稿流程](packages/mcp/skills/tomo-ui/SKILL.md#contribute)整理这个组件。先查重，用合成数据提取通用示例，检查主题、键盘和窄屏表现。按 [PR 模板](.github/PULL_REQUEST_TEMPLATE.md)给我本地补丁和草稿，列出验证结果，先不上传。

Agents can call `get_skill({"topic":"contribute"})` over MCP or read the [same steps on GitHub](packages/mcp/skills/tomo-ui/SKILL.md#contribute). The workflow prepares a local patch and PR draft. Sharing requires your approval.

[贡献看板](https://tomo.kenvoai.com/contributions)展示公开仓库 `main` 的提交和向它新建的 PR。可切换近 7、30、90 个 UTC 自然日，按账号查看贡献，点开动态追溯 GitHub 原文。PR 以创建时间归入时段，按当前状态分类。目录收录数量直接来自组件库，与时间筛选无关。

## Packages

- `@tomo-design/tokens` — 9-axis appearance engine (`standard | glass | studio`, Light/Dark, 6 Accents, 10 Backdrops, Size, Radius, Font, Contrast, Motion, Opaque) + Tomo `TokenCollection` compiler
- `@tomo-design/motion` — 0.9 tempo motion curves, spring presets, and reduced-motion utilities
- `@tomo-design/ui` — Core Base UI React primitives + 6 semantic surface materials
- `@tomo-design/blocks` — Agent OSS & AI Agent workflow blocks
- `@tomo-design/templates` — Full-page workspace templates
- `@tomo-design/cape-adapter` — Browser and Node.js HTML/CSS renderer and `.tomo` archive reader and writer
- `@tomo-design/registry` — shadcn v4-compatible registry generator (`/r/{slug}.json`)
- `@tomo-design/mcp` — Model Context Protocol server + Agent Skill (`SKILL.md`) + `llms.txt`
- `@tomo-design/web` — Showcase website, Playground, and Docs

## 官网与主题

右下角的调色盘提供「主题」「玻璃」「细节」三个设置页，全站共用。首页标题和主按钮跟随强调色。切换强调色、风格或明暗模式时，首页大图、协作光标和调色盘头像同步预览下一个角色。Glass 面板可调透明度，也可恢复当前模式的推荐值。开启「不透明」或系统减少透明度后使用实色。顶栏的语言按钮在中文和英文之间切换，语言与外观独立保存。组件、区块与模板目录按内容高度自动分栏。官网只提供 .tomo 下载，模板包含桌面和手机两张画板。工作台、实验室、角色与助手可从页脚或全站搜索进入。

官网语言覆盖导航、检索、文档、目录、详情、基础组件示例、首页和品牌演示。组件的源码、用户输入、工作台原稿及部分业务示例数据保留原文。宿主可通过 `<TomoLocaleProvider value="en">` 设置已适配组件的语言。两个 CLI 品牌场景也接受 `locale="en"`，默认 `zh-CN`。

官网和在线预览自托管 Inter 与 JetBrains Mono 的拉丁字形，中文使用系统字体。设计稿保留语言与字体栈，离线打开时如未安装对应字体会使用后备字体。工作台画板在首次打开工作台时加载，下载内容与 CLI 导出一致。

## MCP 与 Agent Skill

使用 `get_skill({"topic":"tomo-sync"})` 获取设计稿说明。用 `export_tomo_archive` 将画板打包为可编辑的 `.tomo` 文件。向 Tomo 写入画板时，为 `render_cape_frame` 明确指定 `target: "tomo"`，检查目标与版本后再执行返回的写入计划。

在本仓库运行 `pnpm build`，然后用 `node /path/to/tomo-ui/packages/mcp/bin/tomo-ui-mcp.js` 启动 stdio 服务。路径替换成实际仓库位置。更新后重新构建并重启已有服务。仅构建 MCP 包不会生成品牌原图和源码。

[Skill](packages/mcp/skills/tomo-ui/SKILL.md#brand) 与官网「文档 → AI 工作流」提供接入示例。以下为 MCP 工具调用，图片通过带 MIME 类型的 image 块返回，文本文件返回 UTF-8 源码。

```text
get_skill({"topic":"brand"})
search_components({"query":"","kind":"brand"})
get_brand({"slug":"tomo-brand"})
get_brand({"slug":"tomo-brand","path":"assets/02-designer.webp"})
get_brand({"slug":"tomo-brand","path":"assets/Designer.webp"})
get_brand({"slug":"tomo-brand","path":"components/brand-kit.tsx"})
install_command({"slug":"tomo-friends"})
```

品牌包复用 Go CLI 清单，同一份原图与示例可按路径单独读取。安装命令只返回文本，完整目录用 Go CLI 导出。官网的 `SKILL.md` 和 `llms.txt` 随构建更新。发布构建应设置 `TOMO_UI_SITE_URL` 为静态站点根地址，含部署子路径，不含哈希路由。默认指向本地开发站。

## 移动适配

[移动适配规范](packages/mcp/skills/tomo-ui/SKILL.md#mobile) 与官网 `/docs/mobile` 共用同一份内容。需要完整工作区时使用 `ResponsiveWorkspace`，已有页面布局时可单独接入 `MobileTabBar`。通过 MCP 调用 `get_skill` 并传入 `{"topic":"mobile"}` 可读取规范与验收步骤。

## Go CLI

从官网「CLI 与贡献」选择 macOS、Linux 或 Windows 对应的 ZIP。核对 SHA-256 后解压，在终端运行 `./tomo-ui`。PowerShell 下使用 `.\tomo-ui.exe`。可执行文件内置发布时的组件清单、品牌素材、源码与工作台，运行时无需 Node.js、Go 或网络。

从 v0.3.0 起，可直接获取官网使用的 IP 素材和交互示例。按需选择一个包即可。两个场景都含完整素材。

```sh
./tomo-ui list --kind brand
./tomo-ui search assets/Designer.webp --kind brand
./tomo-ui add tomo-brand
./tomo-ui add tomo-friends
./tomo-ui add tomo-assistant
```

- `tomo-brand` 导出 9 款头像、11 张插画、4 个 SVG 和只依赖 React 的图片组件。每个角色都有配套大图。可直接取用 `assets/` 下的原图，例如设计师头像 `02-designer.webp` 和透明插画 `Designer.webp`。
- `tomo-friends/TomoFriends.tsx` 默认导出头像选择器、空工作区与项目搜索示例。切换 `accent`、`look` 或 `mode` 会依次预览九个角色，同时改多项只前进一位。点「使用这个头像」才更新当前头像。`tomo-assistant/TomoAssistant.tsx` 默认导出本地演示，包含助手入口、图表与审批流程。
- 使用 React 19 + Vite 时保持目录结构，参考包内 Markdown 安装所需的公开依赖。场景提供编译好的样式及本地 Tomo 源码，无需链接私有包。品牌包支持检索、查看和导出。

```tsx
import { friends, TomoAvatar, TomoIllustration, TomoLogo } from './tomo-brand'

export default function Example({ index = 1 }) {
  const friend = friends[index] ?? friends[0]
  return <>
    <TomoLogo mode="light" />
    <TomoAvatar friend={friend.id} size={48} />
    <TomoIllustration scene={friend.scene} width={240} />
  </>
}
```

### 组件、区块和工作台

```sh
./tomo-ui search 审批 --kind block
./tomo-ui show approval-request --json
./tomo-ui add approval-request --out approval-demo
./tomo-ui check block approval-demo/blocks/ApprovalRequest.tsx
./tomo-ui pack block approval-demo/blocks/ApprovalRequest.tsx --name approval-request
./tomo-ui workbench
./tomo-ui pack tomo Tomo-Workbench.tomo --out workbench-review.zip
```

`add` 将源码与相对引用的辅助模块写到新目录，不安装依赖，也不覆盖已有文件。运行 React 代码仍需按 `show` 列出的依赖配置项目，部分条目需要工作区里的 `@tomo-design/*` 包。`workbench` 默认导出 `.tomo`，需要兼容格式时可指定 `--format cape`。官网和 CLI 提供同一份工作台设计稿，含 5 页、8 张画板和 36 个设计变量。项目库、批注和画布设置中的 Tomo 角色素材均已内嵌，可以离线查看。

`check` 对单份 TSX 或设计稿做静态预检。`pack` 生成原文件与 `manifest.json` 组成的 ZIP，清单记录类型、名称、大小和 SHA-256。共享源码请用 `--name` 明确指定条目。提交合并请求时附上必要的依赖、使用示例与验证结果。工具不会上传文件或执行投稿代码，维护者仍需人工审核。

## 本地构建与验证

开发环境使用 Go 1.24 或更新版本、Node.js 22.18+ 和仓库指定的 pnpm。`pnpm build:cli` 先从 React 包、Registry 与工作台源文件准备数据，再用 Go 标准库构建本机可执行文件 `.artifacts/tomo-ui` 和五个架构对应的 ZIP。`pnpm build` 会同时生成 CLI 和官网。`pnpm verify:cli` 检查各平台文件、散列值、目标架构，并在空目录用本机版本逐项验证离线工作流。

```bash
pnpm install
pnpm build
pnpm test:cli
pnpm verify:cli
pnpm typecheck
pnpm test
pnpm build:tomo
pnpm verify:tomo
pnpm build:oss
pnpm verify:web
```

### 公开站点与贡献数据

从公开仓库 `tomo-design-team/ui` 的干净检出构建，确保站点和 CLI 的源码版本可在 GitHub 查到。发布前可用已登录的 GitHub CLI 执行 `pnpm snapshot:contributions`，再执行 `pnpm build:public`、`TOMO_UI_PUBLIC=1 pnpm verify:cli` 和 `pnpm verify:public:web`。普通构建无须 GitHub 登录。快照只保存在忽略的 `.artifacts/` 目录中，构建时随看板按需加载。

[GitHub Actions](.github/workflows/contributions.yml) 在 `main` 收到推送、PR 新建、重新打开、编辑或关闭时更新统计，每天按 UTC 刷新一次日期。流程仅运行 `main` 上的采集脚本，使用本次运行的临时凭据，只向 `contribution-data` 分支写入清洗后的 JSON。该分支的更新不计入看板。

公开站的 `/api/contributions` 优先读取这份 JSON，文件不可用或超过 36 小时时尝试匿名访问 GitHub API，成功后缓存 15 分钟。每类活动最多读取 300 条，未读完时页面会明确提示。接口不可用时显示带采集时间的上次结果或快照，没有数据则显示暂不可用。贡献人数按可展示的 GitHub 账号去重，排除机器人和未关联账号。接口不返回邮箱、提交正文或 PR 正文。
