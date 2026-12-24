# UI Stacks 对齐基准与扩展偏离清单

> **核心原则**：在未明确确认新方案前，`tomo-ui` 的基础组件、Design Tokens、动效曲线与交互细节一律先查证并严格对齐 `https://uistacks.dev/`，不得无依据偏离。
> 凡经确认在 `uistacks.dev` 之外新增的能力、视觉调整或 Tomo 专属扩展，必须集中归档于本文档，写清原因、精确差异、涉及文件与回退/迭代口径。

## 快速索引

| 编号 | 项目 | 类别 | 状态 / 基准提交 | 核心涉及文件 |
| --- | --- | --- | --- | --- |
| 1 | Dark `Graphite` `--select` 对比度增强 | 视觉对比度调整 | 当前提交 | `packages/tokens/src/presets.ts`、`packages/tokens/styles/tomo-ui.css`、`packages/ui/src/primitives/Forms.tsx` |
| 2 | Glass 专属 Backdrop 隔离 & 色卡交互体验增强 | 外观机制与站点交互 | `7eaac6e`（配套 `776219b`） | `packages/tokens/src/appearance.ts`、`packages/tokens/src/presets.ts`、`packages/tokens/scripts/styles.mjs`、`apps/web/src/components/AppearancePopover.tsx` |
| 3 | 首屏 Zero-FOUC 启动页 & OSS 分片真实进度加载器 | 内网部署与加载体验 | `7684fad` | `apps/web/index.html`、`apps/web/src/main.tsx`、`apps/web/src/styles/app.css`、`scripts/pack-oss-bundle.mjs` |
| 4 | Tomo / Cape 生态专属能力 | 产品生态扩展 | 长期维护 | `packages/cape-adapter/`、`packages/registry/`、`packages/mcp/`、`cli/`、`apps/web/src/pages/WorkbenchPage.tsx` |
| 5 | Tomo 品牌首页、角色与助手演示 | 官网专属扩展 | 2026-12-24 用户确认 | `apps/web/public/brand/`、`apps/web/src/components/brand.tsx`、`apps/web/src/pages/`、`scripts/pack-oss-bundle.mjs` |
| 6 | 实时预览与 CLI 品牌包 | 交付方式 | v0.3.0 | `apps/web/cli/`、`scripts/build-brand.mjs` |
| 7 | 唯一调色盘、双语目录与品牌 MCP | 官网与工具 | v0.4.0 | `apps/web/src/`、`packages/mcp/` |
| 8 | 首页强调色、角色大图与 Glass 透明度 | 官网与主题扩展 | v0.5.0 | `packages/tokens/`、`apps/web/src/`、`apps/web/public/brand/` |
| 9 | 首页 Agent 接入与设计资源 | 官网 | 首页入口 | `apps/web/src/pages/HomePage.tsx` |
| 10 | 区块瀑布流与 .tomo 设计稿 | 官网与工具 | v0.6.0 | `apps/web/src/components/Catalog.tsx`、`packages/mcp/` |
| 11 | 模板瀑布流与单一导出入口 | 官网 | v0.6.1 | `apps/web/src/components/{Catalog,DesignDownload}.tsx` |
| 12 | 右下角调色盘与首页插画避让 | 官网 | v0.6.2 | `apps/web/src/components/AppearancePopover.tsx`、`apps/web/src/styles/` |
| 13 | 双语排版、调色盘滚动定位与首屏资源 | 组件、官网与导出 | v0.7.0 | `packages/{tokens,ui,cape-adapter}/`、`apps/web/`、`scripts/pack-oss-bundle.mjs` |
| 13.1 | 官网首屏分包与独立外网发布 | 官网与工具 | v0.7.1 | `apps/web/`、`scripts/`、`cli/`、`wrangler.jsonc` |
| 13.2 | Tomo 统一入口与 Mac 桌面端 | 官网 | v0.8.0 | `apps/web/`、`scripts/` |
| 14 | npm Scope 迁移 | 包与工具 | @tomo-design | `packages/`、`apps/web/`、`scripts/` |
| 15 | 组件贡献与 Agent 投稿 | 社区与工具 | 贡献指南 | `CONTRIBUTING.md`、`packages/mcp/` |
| 16 | GitHub 贡献看板 | 官网与社区 | 2026-12-24 | `apps/web/src/pages/ContributionsPage.tsx`、`worker/contributions.ts` |

---

## 1. Dark `Graphite` `--select` 对比度增强

### 原因
在深色模式（尤其是 Dark Glass、Dark Standard 与 Dark Studio）下，`Slider`、`Switch`、`Progress` 与 `TokenBudget` 等控件依赖 `--select` 与未选轨道 `--track-strong`（`#484848`）形成清晰视觉区分。原 `uistacks.dev` 深色 `Graphite` 的 `--select` 为 `#5b5b63`，与 `#484848` 亮度过于接近（亮度差仅 `+19`、对比度约 `1.37:1`），导致深色 `Graphite` 下滑块已选填充和开关选中态难以一眼辨认。

### 与 `uistacks.dev` 的精确差异
- **严格对齐部分（零偏离）**：
  - `Slider` 未选轨道采用 `bg-track-strong`（浅色 `#d4d4d8` / 深色 `#484848`，不被 Glass `tint` 洗淡），与 `uistacks.dev` 一致；
  - `Range.Control` 保持触控友好的 `h-7`（28px，纵向为 `w-7`），悬停轨道使用 `group-hover/track:bg-[color-mix(in_oklab,var(--track-strong)_86%,var(--fg))]` 细微加深；
  - 手柄采用 `size-5`（20px）、纯白底（`bg-on-feature` = `#fff`）、锐利描边阴影 `shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_1px_3px_rgb(0_0_0/0.16)]` 与悬停 `--edge` 光晕 `hover:shadow-[0_0_0_4px_var(--edge),0_0_0_1px_rgb(0_0_0/0.08),0_1px_3px_rgb(0_0_0/0.16)]`。
- **确认偏离部分**：
  - `uistacks.dev` 基准：`graphite.dark['--select'] = '#5b5b63'`
  - `tomo-ui` 实现：`graphite.dark['--select'] = '#85858f'`
    - 相对深色 `--track-strong`（`#484848`）：RGB 亮度提升 `+61`，欧氏色彩距离 `111.7`（原 `#5b5b63` 仅 `38.1`），滑块填充、开关、进度条一眼可辨；
    - 白色 `#ffffff` 勾选图标 / 开关圆点在 `#85858f` 上对比度 `3.65:1`（满足 WCAG AA 非文本 UI 组件 `>= 3.0:1`）；
    - 深色 `--primary-foreground`（`#151518`）文字在 `#85858f` 上对比度 `5.00:1`（满足 WCAG AA 普通正文 `>= 4.5:1`）。

### 涉及文件
- `packages/tokens/src/presets.ts`
- `packages/tokens/styles/tomo-ui.css`
- `packages/tokens/src/tokens.test.ts`
- `packages/ui/src/primitives/Forms.tsx`
- `packages/ui/src/ui.test.ts`
- `scripts/verify-web.mjs`

### 后续迭代与回退口径
- 若上游 `uistacks.dev` 同步提升了 Dark `Graphite` 对比度，优先对齐上游色值并更新本文档；
- 若需严格回退至 `uistacks.dev` 原始值：将 `packages/tokens/src/presets.ts` 中 `graphite.dark['--select']` 改回 `'#5b5b63'`，运行 `node packages/tokens/scripts/styles.mjs` 重新生成 `packages/tokens/styles/tomo-ui.css`，并同步更新 `tokens.test.ts` 与 `verify-web.mjs` 的断言值。

---

## 2. Glass 专属 Backdrop 隔离 & 色卡交互体验增强（`7eaac6e`）

### 原因
1. 从带彩色壁纸的 `Glass` 切到 `Standard` 或 `Studio` 时，如果仍应用 `tint` 半透明覆写或 `--tomo-stage` 渐变，会洗淡不透明画布、破坏 `Standard` / `Studio` 原本的纯净底色；
2. 深色模式下展示浅色壁纸色卡容易误点并引起亮暗冲突；同时暗色全屏壁纸（`Night`、`Aurora`、`Ember`）直接缩放到 22px 圆形色卡上时中上部过暗，难以区分三者色彩差异。

### 与 `uistacks.dev` 的精确差异
- **Token / CSS 层 Glass 隔离**：
  - `resolveAppearanceVars` 与 `styles.mjs` 将 `tint` 和彩色 `--tomo-stage` 严格限定在 `look === 'glass'`；
  - `Standard` 与 `Studio` 在任何 `backdrop` 值下均输出纯净不透明画布（Light `#f4f4f5` / `#ececee`，Dark `#1a1a1a` / `#141416`），`--tomo-stage: none`。
- **首页 `QuickLook` 精简与按 `mode` 过滤**：
  - 仅在 `look === 'glass'` 时显示壁纸色卡组，`Standard` / `Studio` 自动隐藏；
  - 按当前深浅模式过滤快捷色卡：浅色展示 6 颗（`Plain / Dawn / Lagoon / Dusk / Meadow / Sand`），深色展示 4 颗（`Plain / Night / Aurora / Ember`）。
- **`Plain` 色卡与暗色 22px 专属 `swatch` 渐变**：
  - `Plain` 色卡使用当前模式与外观的真实默认舞台底色（Glass 模式展示 `GLASS_DEFAULT_STAGE[mode]`，非 Glass 展示 `#ececef` / `#232326`），并在浅色色卡上使用深色 `#18181b` 勾选图标（去除重阴影）；
  - `BACKDROP_PRESETS` 为各壁纸增加 22px 圆形专属 `swatch` 预览渐变（特别是 `Night` / `Aurora` / `Ember`），提升小尺寸色卡的辨识度，不影响实际全屏舞台的 `css` 渲染。
- **外观面板 `7 + 3` 双行分组与跨外观直切**：
  - `AppearancePopover` 将全部 10 个壁纸拆分为「浅色 / 默认（7 颗）」与「深色（3 颗）」两行分组；
  - 非 Glass 外观下在 `backdrop` 标签下方显示低噪「仅 Glass」徽标，点击任意彩色壁纸时自动切到 `look: 'glass'` 并联动对应 `mode`（由 `TomoProvider` 的 `applyAppearancePatch` 与 `sanitizeStoredAppearance` 兜底）。

### 涉及文件
- `packages/tokens/src/appearance.ts`
- `packages/tokens/src/presets.ts`
- `packages/tokens/src/types.ts`
- `packages/tokens/scripts/styles.mjs`
- `packages/tokens/styles/tomo-ui.css`
- `packages/ui/src/provider/TomoProvider.tsx`
- `apps/web/src/components/AppearancePopover.tsx`
- `apps/web/src/styles/app.css`

### 后续迭代与回退口径
- 若需调整快捷色卡数量或分组方式，仅修改 `AppearancePopover.tsx` 中的 `QUICK_LIGHT_BACKDROPS` / `QUICK_DARK_BACKDROPS` 与分组渲染，不影响 Token 层；
- 若需取消 Glass 专属隔离，需同步评估 `Standard` / `Studio` 的画布对比度并更新 `tokens.test.ts` 与 `verify-web.mjs`。

---

## 3. 首屏 Zero-FOUC 启动页 & OSS 分片真实进度加载器（`7684fad`）

### 原因
1. 早期 Agent OSS 上传流程将单文件限制为 48 KiB，因此把静态资源切分成多个 `.gz` 分片，浏览器负责解压拼装。v0.7.0 起采用第 13 节的分片预算。
2. 无启动引导壳时，深色模式用户在首帧 HTML 解析到 React 挂载之间会出现白屏闪动，且内网慢速环境下缺少可见加载进度与失败重试入口。

### 与 `uistacks.dev` 的精确差异
- **`uistacks.dev` 基准**：常规直出托管，无分片加载器与首帧阻塞壳。
- **`tomo-ui` 实现**：
  - `apps/web/index.html` 在 `<head>` 内联极简防闪白同步脚本与 `#tomo-boot` 样式：解析 `localStorage['tomo-ui-appearance']`，在首帧绘制前锁定 `html.dark` 与背景色（浅 `#fdfdfd` / 深 `#111111`），居中呈现 40×40 徽标、进度条与状态文案；
  - `scripts/pack-oss-bundle.mjs` 在 v0.6.2 将单文件构建切分为 13 个 `.gz` 分片，浏览器下载后用 `DecompressionStream` 解压，启动页按完成的请求数显示进度。任意分片失败时提供「重新加载」按钮。
  - `apps/web/src/main.tsx` 在 React 首次挂载后平滑移除 `#tomo-boot`；`WorkbenchPage` 等懒加载路由的 `Suspense` 回退统一使用 `.route-loading` 样式并遵守 `data-motion='reduced'` / `prefers-reduced-motion`。

### 涉及文件
- `apps/web/index.html`
- `apps/web/src/main.tsx`
- `apps/web/src/styles/app.css`
- `scripts/pack-oss-bundle.mjs`
- `scripts/verify-web.mjs`

### 后续迭代与回退口径
- 分片进度加载器仅在 `pnpm build:oss` 产物中生效，与常规 `pnpm build` 解耦。如需切回常规静态托管，使用普通站的构建入口和路由配置。
- 首屏防闪白 `#tomo-boot` 与 `main.tsx` 移除逻辑成对维护，任何修改必须通过 `verify-web.mjs` 中的 `verifyBootLoading`（浅色/深色首屏 + OSS 分片进度 + 失败重试）。

---

## 4. Tomo / Cape 生态专属能力

### 原因
`tomo-ui` 不仅提供 React 组件与官网展示，还承担与 Tomo / Cape 桌面设计工具互通的独立画板导出、离线分发与 Agent 检索职责。

### 与 `uistacks.dev` 的精确差异
- **`uistacks.dev` 基准**：面向 React / Tailwind 开发者的组件预览、代码复制与主题配置站点。
- **`tomo-ui` 生态扩展**：
  1. **`.tomo` / `.cape` 独立画板与 MCP Payload（`packages/cape-adapter`）**：把任意组件、Block、Template 预渲染为无 `<script>`、无外部资源、保留 `data-name` 与 CSS Token 引用的独立 HTML/CSS、ZIP 归档以及 `set_tokens -> write_frame / write_html` MCP 调用载荷，所有 Token 值满足 Tomo `validateTokenCollection`；
  2. **Tomo 工作台 8 张已验收画板（`WorkbenchPage`）**：在 `/workbench` 提供 5 页 8 张沙箱画板预览与 `.tomo` / `.cape` 下载，并与 CLI 离线产物字节级一致；
  3. **5 平台离线 Go CLI（`cli/`）**：支持 `darwin-amd64`、`darwin-arm64`、`linux-amd64`、`linux-arm64`、`windows-amd64` 离线安装组件与导出画板，官网 `/docs/cli` 提供真实 ZIP 下载与可见 SHA-256 校验；
  4. **单源 shadcn Registry & MCP Server / `llms.txt`（`packages/registry`、`packages/mcp`）**：所有清单与元数据直接消费各包 catalog，不维护手写漂移副本。

### 涉及文件
- `packages/cape-adapter/`
- `packages/registry/`
- `packages/mcp/`
- `cli/`
- `apps/web/src/pages/WorkbenchPage.tsx`
- `apps/web/src/components/cape.ts`
- `scripts/build-cli.mjs`
- `scripts/build-registry.ts`
- `scripts/build-cape-showcase.mjs`
- `scripts/workbench.mjs`

### 后续迭代与回退口径
- 生态扩展层仅消费 `packages/tokens`、`packages/motion`、`packages/ui`、`packages/blocks`、`packages/templates` 的单源输出，不得反向篡改基础组件与 `uistacks.dev` 对齐的视觉/交互规范。

---

## 后续迭代规范

1. **先查证再改动**：修改任意基础原语、Token、动效时长/缓动或交互行为前，必须先核验 `https://uistacks.dev/` 的实际实现与计算样式。
2. **偏离先确认**：若因无障碍对比度、跨外观隔离、内网部署限制或 Tomo / Cape 生态需求必须偏离基准，须先明确依据并确认方案，禁止静默漂移。
3. **代码与文档同提交**：所有经确认的新偏离或扩展，必须在同一提交内同步补充到本文档（含原因、基准 vs 实现、文件清单与回退口径），并补齐对应单测与 `scripts/verify-web.mjs` E2E 回归检查。
4. **回退与同步审计**：定期对照 `uistacks.dev` 复查本文档条目——若上游已采纳类似修复，优先收敛回严格对齐并清理过时偏离项。

---

## 5. Tomo 品牌首页、角色与助手演示

### 原因与差异

用户已确认兔头与橙色光标标志、两套首页原画、九款角色头像、两张空状态和助手演示。官网在 UI Stacks 的组件展示之外加入这些 Tomo 专属内容，便于预览品牌素材在真实控件和工作流程中的表现。

- 顶栏、页脚、启动页与浏览器图标使用同一套品牌资产。首版浅色 Glass 首页使用跃出画框的 Tomo，深色或 Studio 使用画笔形象。主视觉的后续调整见第 7、8 节。首页增加玻璃顶栏、响应式主视觉和进入演示的链接。保留原有 Standard、Glass、Studio、独立深浅色开关、壁纸、动效和不透明设置。组件墙仍使用原有组件，更新日期来自官网构建元数据。
- 新增 `/friends` 角色、空工作区和项目搜索示例。应用头像后，首页成员列表同步更新。外观由原有 Provider 管理，头像选择仅存在当前网页实例中。选取本地文件只展示名称和大小，项目内容不会被读取或上传。
- 新增 `/assistant` 本地助手示例，复用 `ApprovalRequest` 展示变更审阅，区分图表缺失记录和真实零值。示例无模型调用，批准、拒绝、批注意见都仅影响演示状态。
- 两条路由均可从导航和全局搜索进入。官网搜索无匹配项时增加角色插画和清空关键词操作。这些路由与插画不计入组件、Block 或模板数量。通用包、Registry、CLI、已有工作台归档的公开接口不变。

### 涉及文件与验证

- `apps/web/public/brand/`、`apps/web/public/tomo.svg`、`apps/web/index.html`、`apps/web/vite.config.ts` 和 `scripts/pack-oss-bundle.mjs` 共用同一份启动图标。OSS 发布清单包含品牌图片与图标，普通静态文件仍执行 48 KiB 上限。保留旧的版本化分片，核验新资源后最后更新入口。
- `apps/web/src/main.tsx`、`catalog.ts`、`components/{Shell,SearchDialog,Catalog,brand}.tsx`、`pages/{HomePage,FriendsPage,AssistantPage}.tsx` 与 `styles/{app,home,friends,assistant}.css` 负责品牌展示、路由与交互。
- `scripts/verify-web.mjs` 与 `scripts/verify-brand.mjs` 使用本仓的 Playwright 开发依赖验证手机与 OSS 子路径，覆盖主题切换、图片解码、头像还原、跨页同步、模板和搜索、助手图区分缺失与零值。执行 `pnpm build && pnpm build:oss && pnpm verify:web`。

### 迭代与回退

后续调整优先替换品牌资源与官网样式，保留组件库原有外观约定。回退时可恢复上一版 OSS 入口和图标，再一起回退官网页面、路由、样式、图片清单及相应测试。无需迁移用户数据，也无需更换通用组件版本。

## 6. 官网实时预览与 CLI 品牌包（v0.3.0）

### 原因与基准差异

用户希望在自己的项目里复用 Tomo IP，并改善中等宽度下 Studio 双列预览贴边、头像入口不明确和图表提示遮挡的问题。本次在官网组合层扩展 UI Stacks 的组件展示方式，通用控件、配色表、动效曲线和 Registry 的原有 93 个条目保持不变。

- 首页的标准、玻璃与工作室画布保留各自的背景和透明度。Studio 改为连续圆角和等距内边距。成员与存储使用同一行的胶囊选项卡，头像组增加换头像链接，当日用量使用低对比背景。宽度不超过 720px 时工具栏换行、卡片单列，721–1120px 时双列，之后三列。强调色选择器复用原有六色预设，默认蓝色并尊重已保存选择。
- 品牌资源独立于基础组件清单。官网与 Go CLI 共用 `apps/web/src/brand-catalog.ts`、图片组件和原始图像。三个品牌包支持 `list`、`search`、`show` 和 `add`，可用 `--kind brand` 过滤前两种命令。导出图片按原字节写入，目录受原有路径校验保护。投稿类型与工作台设计稿保持不变。
- 官网和 CLI 版本读取 `apps/web/package.json`，独立于各组件包及 Registry 版本。品牌条目的更新时间来自对应入口源码的 Git 记录，修订号由导出内容生成。图片组件仅依赖 React。角色与助手示例保留可编辑源码、公开依赖说明和作用于示例容器的预编译样式，使用支持 CSS `@scope` 的浏览器。CLI 不联网或自动安装依赖。

### 修改位置与验证

- 官网涉及 `apps/web/src/components/{brand,brand-kit,brand-url,Shell,AppearancePopover}.*`、`pages/{HomePage,CliGuide,FriendsPage,AssistantPage}.tsx`、`styles/{home,app}.css` 与 `catalog.ts`。
- 导出涉及 `apps/web/cli/`、`scripts/{build-cli,build-brand}.mjs`、`cli/{catalog,main}.go` 和 `cli/internal/release/`。运行 `pnpm test:cli` 和 `pnpm verify:cli`，后者校验五个平台的归档，在本机逐项导出，并通过 `scripts/verify-brand-cli.mjs` 在仓库外用 React 和 Vite 构建、解码图片、检查样式隔离与场景交互。
- 运行 `pnpm build`、`pnpm build:oss` 和 `pnpm verify:web`。通过 `scripts/verify-brand.mjs` 与 `scripts/verify-web.mjs` 检查 390、856 和 1440px 下的预览布局、换色持久化、图表键盘操作及各平台的 CLI 复制命令。

### 后续迭代与回退

增改素材时同步调整共享图片组件与解码检查。新增场景应从官网实际源码生成，并复测独立项目。回退时先恢复上一版官网入口指向的静态资源与 CLI 下载，再一起回退本节列出的源码、测试及版本。无需覆盖旧 ZIP、迁移外观偏好或修改相邻 Tomo 工作区。

## 7. 唯一调色盘、双语目录与品牌 MCP（v0.4.0）

### 原因与基准差异

- 按用户确认的官网方向，保留 UI Stacks 参考中的悬浮调色盘。首页、文档、详情和实验室去掉重复的风格、强调色和明暗入口。保留视口、回放和三种风格的并排对照。外观区块演示只作用在自己的预览里。
- 首页插画、标题和装饰线只跟随明暗模式。用户反馈浅色切到 Studio 也会出现深色画笔兔，现将浅色统一为画框兔，深色统一为画笔兔。资源名 A-Glass 和 B-Studio 沿用原名，切换风格只改变表面样式。三种风格各测深浅色，另测 Studio 刷新后插画及 Logo。调色盘的键盘顺序紧跟顶栏，读屏名称跟随当前语言。
- 去掉首页中段重复的角色和助手推广卡，两项入口放在页脚。首页协作光标、调色盘和角色选择器共享同一个预览。风格或深浅模式改变时按九个角色的顺序前进一位，同时改两项也只算一次。恢复主题、改语言和调字号均不前进。官网用当前标签页的会话存储记住预览，已使用的头像及形状仍独立于预览。离线 TomoFriends 的预览只保存在内存中。
- Glass 使用已有表面、模糊、饱和度和阴影变量。官网浮层以前使用 94% 的底色，现改用浅色约 56%、深色 60% 的底色。高对比度提升遮盖率，「不透明」和系统减少透明度优先。Standard 与 Studio 的调色盘保持实色。基础配色、动效曲线和品牌图像不变。
- 组件目录将原双栏、最小高度 360px 的演示区换成按内容高度排列的瀑布流，按可用宽度分一至三列。保持源顺序和真实交互，表单展开、字体变化与切换语言时重排。区块与模板仍用原来的独立缩放预览。
- 顶栏保留组件、区块、模板、文档、CLI，工作台、实验室、角色与助手放在页脚并支持搜索。语言偏好独立于外观。导航、目录、文档、组件和品牌场景通过 React 上下文切换中文和英文，用户数据、源码、工作台原稿及部分业务示例保留原文。审批示例传入稳定的请求标识，换语言时保留草稿，换请求、文件或差异时重置。
- Tomo 专属品牌包复用 Go CLI 构建的清单与素材。MCP 增加 `kind: "brand"`、`get_brand` 与品牌安装命令，Skill 增加 Brand 章节。官网发布同源 `SKILL.md` 和 `llms.txt`。品牌包不占用 shadcn Registry 的组件条目。

### 文件与验收

- 官网涉及 `apps/web/src/{locale,catalog,metadata-en}.*`、`components/`、`pages/`、`demos/`、`styles/`、启动页和 Vite 配置。主题恢复状态与角色预览涉及 `packages/ui/src/provider/TomoProvider.tsx`、`apps/web/src/components/brand.tsx` 和 `scripts/build-brand.mjs`。共享语言与可访问名称在 `packages/ui/src/provider/locale.tsx`、`primitives/`，首页演示在 `packages/blocks/src/`。场景出口在 `apps/web/cli/` 和 `scripts/build-brand.mjs`。
- 服务与说明在 `packages/mcp/src/`、`packages/mcp/skills/tomo-ui/SKILL.md`、`scripts/build-registry.ts`、`scripts/pack-oss-bundle.mjs`。先运行 `pnpm build`，再执行类型检查、单测、Go CLI 检查与 `pnpm verify:cli`。使用 `pnpm build:oss` 和 `pnpm verify:web` 验证品牌指南与文件、主题和语言持久化、透明度、手机滚动、目录高度及弹性布局。品牌示例在仓外项目核对两个语言版本。

### 迭代与回退

新文案使用同一语言上下文，新增素材只修改共享品牌源。部署前先校验依赖，再切换入口。回退时恢复上一版入口、索引、指南和变动的 Registry 文件，保留旧哈希资源与下载包。源码与 MCP 同步回退并重建，既有外观数据无需迁移。

## 8. 首页强调色、角色大图与 Glass 透明度（v0.5.0）

### 原因与差异

用户标注了三处体验问题。强调色没有覆盖标题和主按钮，首页大图没有跟随头像，玻璃材质也缺少透明度读数。沿用 UI Stacks 的六种强调色、分段选项、开关和滑块交互，在 Tomo 的全局外观面板及品牌首页增加以下行为。

- 标题、下划线、装饰线、光晕、主按钮和工具栏选中态共用当前强调色。亮色按钮适当压暗以保证白字对比度。Logo、橙色鼠标指针和角色自身配色保持原画。
- 改变强调色、风格或深浅模式时，大图、姓名、预览头像和角色选择器一起前进一位，九款循环。同时变更多项只前进一次。切换语言、修改透明度、重复选择、刷新页面都保留预览。手动应用的头像仍独立。只有深色模式的设计师使用画笔原画，浅色设计师使用玻璃画板插画。
- 在原有不透明开关下增加 Glass 透明度滑块。数值表示常规表面透出的背景比例，0% 为实色，上限 50%。自动建议为浅色 44%、深色 40%，高对比度下分别为 22% 和 25%。手动值随外观持久化，点击建议值可恢复自动调整。Standard、Studio、不透明开关及系统减少透明度都优先显示实色，并保留 Glass 偏好。导出的 CSS 包含系统减少透明度的回退规则。
- Go CLI 与 MCP 共享 24 份品牌素材，包括 9 款头像、11 张透明插画和 4 个 SVG。新增的六张插画沿用原有角色设定。通过 `friends` 的 `id` 和 `scene` 配对使用，保留原有图片地址与组件接口。

### 文件与验收

- `packages/tokens/src/{appearance,palette,types}.ts` 定义推荐值、透明度范围和材质，`packages/tokens/scripts/` 生成配套样式。`apps/web/src/components/AppearancePopover.tsx`、`styles/{app,home}.css`、`pages/{DocsPage,HomePage}.tsx` 负责面板、首页和文档。透明度只作用于材质背景，文字和控件内容保持不透明。
- `apps/web/public/brand/`、`apps/web/src/components/{brand,brand-kit}.tsx`、`brand-catalog.ts` 和 `pages/CliGuide.tsx` 维护角色映射与示例。`scripts/build-brand.mjs`、`cli/catalog.go`、`packages/mcp/src/tools.ts` 和 `packages/mcp/skills/tomo-ui/SKILL.md` 负责离线包、检索和调用参数。
- `pnpm test` 校验偏好、CSS、Token 和 MCP 参数。`pnpm verify:web` 检查六色、角色大图解码和轮换、浅色 Studio、建议值、键盘操作、持久化及实测表面透明度。`pnpm verify:cli` 在独立项目中验证图像与角色联动。

### 迭代与回退

扩充角色时同步更新头像和场景映射，执行图片解码与完整轮换验收。若需回退，恢复 v0.4.0 的源码与原入口、Registry 及使用指南，保留带哈希的历史资源和下载包。旧版会忽略透明度字段，无需清除用户外观偏好。

## 9. 首页 Agent 接入与设计资源

### 原因与差异

用户希望从首屏接入 Agent、下载 CLI 和查看桌面端等设计示例。沿用 UI Stacks 的主次操作层级和 Tomo UI 现有 Popover，在 Tomo 品牌首页增加专用资源入口，保留组件浏览、角色轮换、全局外观和语言切换。

- 原「Tomo 工作台」次按钮改为「接入 Agent」，打开含 MCP 配置、Skill 下载和调用示例的文档。工作台移至「桌面端设计」，仍可浏览和下载原来的八张画板。「移动端设计」打开移动规范与可操作的底栏示例。
- 首屏的单条品牌安装命令换成一行资源入口。「下载 CLI」按平台列出 ZIP，并提供校验与安装指南。品牌包命令仍可在 CLI 指南中复制。下载地址、文件名、平台名称和 macOS 提示由首页与文档共用，版本及文件信息来自构建清单。
- 入口根据可用宽度收紧间距，英文窄屏隐藏辅助图标。Glass 下载浮层复用全局搜索和外观面板的材质与降低透明度规则。

### 文件、验收与回退

- 官网改动在 `apps/web/src/cli-release.ts`、`pages/{HomePage,CliGuide}.tsx` 和 `styles/{app,home}.css`。未修改组件 API、CLI 或设计稿格式。
- `scripts/verify-brand.mjs` 和 `scripts/verify-web.mjs` 通过 `pnpm verify:web` 覆盖中英文导航、320px 操作、键盘关闭、五个平台与指南的下载链接一致性、普通路径和 OSS 哈希路由。增加平台时由发布清单提供文件，同步补充平台名称与回归用例。
- 回退可恢复上一版官网入口和对应的首页、指南、样式与测试，移除新增的共享下载映射。保留已有的哈希资源、CLI 安装包与用户偏好。

## 10. 区块瀑布流与 .tomo 设计稿（官网与 CLI v0.6.0）

### 原因与基准差异

用户希望减少浏览区块时的留白和滚动距离，并突出 Tomo 的原生设计稿。沿用 UI Stacks 的卡片和菜单交互，在 Tomo UI 官网扩展目录布局、归档入口及接入指南。

- 本节取代第 7 节的区块固定预览。区块目录取消桌面 400px、手机 320px 的固定卡高，和组件目录共用按内容高度排布的网格。列宽以 280px 为下限，窄屏允许缩至容器宽，按可用宽度显示一至三列。区块缩略预览按 70% 排版，保留示例自己的滚动区域。点击整卡进入详情。筛选、切换语言、字体变化和窗口缩放会触发重排，键盘顺序与清单一致。模板保留原尺寸预览。
- 首页、文档、目录详情和工作台以 .tomo 为主。主按钮一键导出设计稿，下拉菜单「其他格式」保留 .cape。文档沿用 /docs/cape-tomo 路径，兼容原有链接。空工作区示例接受两种非空文件，文件内容由调用方解析。区块包更新至 v0.1.1。
- MCP v0.4.0 和 Skill 推荐 tomo-sync 与 export_tomo_archive。官网写入示例默认选择 Tomo，显式传入目标。保留 cape-sync 别名、既有工具名和参数默认值。归档结构与文件读写接口不变。

### 文件与验收

- 目录与导出涉及 `apps/web/src/components/{Catalog,DesignDownload,Detail}.tsx`、`pages/{BlocksPage,HomePage,WorkbenchPage,DocsPage,CliGuide}.tsx`、`styles/{app,workbench}.css`、`catalog.ts`、`metadata-en.ts` 及 `demos/`。普通站与 OSS 入口共用 `apps/web/index.html` 的标题和描述，打包逻辑在 `apps/web/vite.config.ts` 和 `scripts/pack-oss-bundle.mjs`。
- 示例、帮助与接入指南涉及 `packages/blocks/src/{agent-ops,collab-states}/`、`cli/main.go`、`packages/mcp/src/`、`packages/mcp/skills/tomo-ui/SKILL.md`、`scripts/cape-showcase-entry.tsx` 和 `README.md`。修改区块后同步重建 Registry 和五个平台的 CLI 安装包。
- 运行 `pnpm build`、`pnpm build:oss`、`pnpm typecheck`、`pnpm test`、`pnpm test:cli`、`pnpm verify:cli` 和 `pnpm build:tomo`。通过 `pnpm verify:web` 核对一至三列、边界、卡间距、源顺序、搜索和分类重排、主按钮和兼容下载、归档回读与 MCP 目标切换。

### 迭代与回退

新增区块复用目录布局，在窄屏和多列下检查预览边界。新增兼容格式统一放入共享下载菜单。回退时恢复上一版（`ba59199`）的入口、Registry、指南和对应源码及版本，重建官网、CLI 与 MCP。保留原有哈希资源与下载包，无需迁移设计稿或用户偏好。

## 11. 模板瀑布流与官网单一导出入口（官网与 CLI v0.6.1）

### 原因与基准差异

用户希望模板和组件、区块使用同一种浏览方式，并指出详情页的下拉菜单仍显示旧格式。本节取代第 10 节的模板固定预览和官网格式菜单。沿用 UI Stacks 的卡片与按钮样式，以下调整仅用于 Tomo UI 的目录和设计稿入口。

- 三类目录共用按内容高度分栏的网格。模板按可用宽度显示一至两列，标题旁显示实际数量。取消 420px 和 320px 的固定卡高。缩略图按模板的桌面宽度等比缩放，并展开内部内容，避免截掉文件列表和消息编辑器。详情页与导出的桌面和手机画板保留原尺寸与滚动行为。
- 组件、区块、模板的详情页顶部和设计稿章节，以及工作台均只显示一个 .tomo 导出或下载按钮。官网的「复制 MCP」直接提供 Tomo 的 set_tokens 和 write_html 参数。设计稿文档改用 `/docs/tomo`，旧链接 `/docs/cape-tomo` 仍可访问。官网指南移除其他格式菜单说明。CLI、MCP 和归档库保留原兼容能力。

### 文件、验收与回退

- 目录与导出涉及 `apps/web/src/components/{Catalog,DesignDownload,Detail}.tsx`、`components/cape.ts`、`pages/{TemplatesPage,WorkbenchPage}.tsx` 及 `styles/{app,workbench}.css`。导航与说明涉及 `catalog.ts`、`pages/{HomePage,DocsPage,CliGuide}.tsx` 和 `README.md`。官网和 CLI 继续共用 `apps/web/package.json` 中的版本号。
- 运行 `pnpm build`、`pnpm build:oss`、`pnpm typecheck`、`pnpm test`、`pnpm test:cli` 和 `pnpm verify:cli`。通过 `scripts/verify-web.mjs` 的 `pnpm verify:web` 核对模板分栏、内容边界、详情跳转、AgentRoster 导出区、原生归档回读、两种画板宽度和工作台下载。
- 增加模板时核对缩略图与详情页的内容边界，保持清单顺序。回退时恢复 `a81fdfa` 的源码、版本和站点入口，保留历史静态资源和安装包，无需修改用户设计稿。

## 12. 右下角调色盘与首页插画避让（官网与 CLI v0.6.2）

### 原因与基准差异

用户希望切换外观时能看清正在轮换的 Tomo 角色。沿用 UI Stacks 的悬浮调色盘和既有控件样式，针对 Tomo 首页右侧插画调整站点布局。原先在视口右侧居中向左展开的长面板，在 1280 × 720 下占高约 590px。

- 全站唯一入口固定在右下角，面板向上展开。高度取 256px、动态视口高度的 35% 和可用空间三者的最小值。页脚为按钮留出空间，窄屏适配安全区。短屏只滚动设置内容，头像、标签、重置和复制主题 CSS 常驻顶部。
- 「主题」包含风格、模式、强调色和对比度。「玻璃」提供背景、不透明开关与透明度。「细节」包括尺寸、圆角、字体和动效。复用 Tomo UI 的 Tabs、Popover 和原有设置控件，保留全站偏好和角色轮换规则。
- 在较矮的窗口中，打开调色盘时为插画上部预留空间，关闭后恢复。减少动效和减少透明度的设置继续生效。本轮保留原有组件排版、目录列数和字体资源。

### 文件、验收与回退

- 涉及 `apps/web/src/components/AppearancePopover.tsx`、`styles/{app,home}.css` 和 `pages/{DocsPage,PlaygroundPage}.tsx`。同步维护 `README.md` 和官网与 CLI 共用的 `apps/web/package.json` 版本号。
- 运行 `pnpm build`、`pnpm build:oss`、`pnpm typecheck`、`pnpm test`、`pnpm test:cli`、`pnpm verify:cli` 和 `pnpm verify:web`。由 `scripts/verify-brand.mjs` 和 `scripts/verify-web.mjs` 覆盖面板定位、首屏插画可见范围、键盘切换与回焦、中英标签、透明度与壁纸联动、触屏和 320 × 480 的内部滚动。
- 新增角色或调整首页时，复查横屏和短屏上的眼睛位置。回退可恢复 `97e12b1` 的官网入口、相应源码、版本及测试。无需迁移用户偏好或重新导出设计稿。

## 13. 双语排版、调色盘滚动定位与首屏资源（官网与 CLI v0.7.0）

### 原因与基准差异

用户确认了中英文 Button 试样，要求减小官网首屏传输量，并反馈右下角调色盘会随页面滚动。用 1440px 宽的 Chrome 比对 UI Stacks 组件目录后，Tomo 沿用参考站的标题规格与主按钮表面，保留已确认的三列瀑布流。

- 目录卡标题使用 15px、500 字重、22px 行高。参考站双列大卡圆角 28px，Tomo 的小组件卡宽约 355px，圆角收为 20px。区块、模板与详情页保留 28px。小组件预览上、侧、下留白分别为 22、14、28px。
- 默认中号按钮在 14px 字号下最小高度 36px、左右内边距 14px、行高 20px，随字号缩放。英语用 500 字重与 -0.006em 字距，中文用 400 字重与正常字距。保留原有大小号按钮、图标按钮、触控目标、边线、阴影和动效。
- 官网与在线预览使用自托管的 Inter 和 JetBrains Mono 拉丁可变字体，中文由系统字体栈提供。为控制传输量，Inter 只保留官方字重轴版本。静态导出记录语言和字体栈，离线时根据本机已安装字体回退，画板不附带字体文件或下载地址。
- 官网调色盘在门户中按视口定位。按钮与面板间距为 7px，滚动发生时和下一帧分别测量。其他 Popover 沿用默认定位。短屏上仍可单独滚动设置内容。

### 官网加载与资源

- OSS 入口先请求默认首页角色图及所需的 Inter。非首页和已选其他角色的会话跳过默认角色预载。首屏只等待一份 CSS 和最多三份 JS 分片，仍显示实际下载进度并可重试。工作台数据按原始 JSON 单独压缩，在首次进入工作台时请求，校验后在本页复用，失败时可重试。
- 只有文件名带内容摘要的 JS 分片和工作台数据使用 160 KiB 上限。普通站点文件维持 48 KiB 上限，五个平台 CLI 压缩包独立校验。发布时先校验依赖再更新入口，保留历史文件。
- 官网不超过 48px 的 TomoAvatar 使用 128px WebP。新增角色时从品牌目录为同名文件生成缩略图，命令为 `cwebp -resize 128 128 -q 85 -m 6 apps/web/public/brand/<文件名> -o apps/web/public/avatars/<文件名>`。大图、CLI 与 MCP 仍使用品牌原图。
- 字体来自 Google Fonts 的 [Inter 4.001 拉丁子集](https://fonts.gstatic.com/s/inter/v21/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2) 与 [JetBrains Mono 2.211 拉丁子集](https://fonts.gstatic.com/s/jetbrainsmono/v24/tDbV2o-flEEny0FZhsfKu5WU4xD7OwGtT0rU.woff2)。保留两份 SIL OFL 1.1 许可，存放在 `apps/web/public/fonts/`。

### 文件、验收与回退

- 排版入口为 `packages/tokens/src/presets.ts`、`packages/ui/src/primitives/Actions.tsx` 和 `apps/web/src/styles/{app,friends}.css`。定位入口为 `Overlays.tsx` 与 `AppearancePopover.tsx`。预览和导出涉及 `Preview.tsx`、`cape.ts`、`packages/cape-adapter/src/` 与 `scripts/cape-showcase-entry.tsx`。
- 资源与构建涉及 `apps/web/{index.html,vite.config.ts,public/avatars,public/fonts}`、`src/components/brand-{kit.tsx,url.ts}`、`src/pages/WorkbenchPage.tsx`、`src/vite-env.d.ts` 和 `scripts/{build-brand,pack-oss-bundle}.mjs`。
- 运行 `pnpm --filter @tomo-ui/tokens check:styles`、`pnpm build`、`pnpm build:oss`、`pnpm typecheck`、`pnpm test`、`pnpm test:cli`、`pnpm verify:cli`、`pnpm build:tomo` 与 `pnpm verify:web`。浏览器回归覆盖字体、头像、连续滚动、短屏、分片和工作台重试，以及独立画板回读。网络对比使用同一浏览器、相同视口和全新上下文，分别报告传输字节与加载时间。
- 回退时恢复 `eaab3a0` 的源码、版本与站点入口及对应 Registry 文件，保留历史哈希资源。外观偏好和既有设计稿无须迁移。

### 13.1 官网首屏分包与独立外网发布（v0.7.1）

用户要求减轻首屏传输，外网使用无井号的链接，内网沿用既有入口。UI Stacks 的组件视觉基准保持不变。双环境路由、可编辑设计稿和离线 CLI 属于 Tomo 自有交付范围。

- `apps/web/src/main.tsx`、`SearchDialog.tsx`、`apps/web/index.html` 与 `vite.config.ts` 将非首页页面延后加载，关闭搜索时跳过结果构建，首页优先加载角色图。内网由 `scripts/pack-oss-bundle.mjs` 打包首页分片与按需页面，共用现有的 Hash 链接和工作台重试逻辑。
- 外网在 `wrangler.jsonc` 只绑定 `tomo.kenvoai.com`，只从 `apps/web/dist-public` 部署。使用 Browser History，`apps/web/public-redirects.txt` 把已知页面路径映射到入口，`public-headers.txt` 设置哈希资源缓存和 Registry 跨域读取。增加页面时同步检查直达及刷新。
- `scripts/{build-registry.ts,build-cli.mjs,workbench.mjs}`、`packages/registry/src/public.ts`、`cli/formats_public.go` 和 `cli/internal/release/` 生成仅支持 `.tomo` 的公开目录、工作台和五平台 CLI。内网保留兼容导出。两个构建共用中间产物，需串行运行并在各自构建后立即校验。
- 内网执行 `pnpm build`、`pnpm build:oss` 与 `pnpm verify:web`。外网用 `pnpm build:public` 自动校验公开文件，再执行 `TOMO_UI_PUBLIC=1 pnpm verify:cli` 和 `pnpm verify:public:web`。上线后运行 `node scripts/verify-public-web.mjs --live`，确认前进后退、详情页刷新、中英切换、单组件与八画板下载。
- 回退时仅切回已通过内容检查的外网版本。首次发布如需撤下，解除该域名与新 Worker 的绑定。内网原站可独立保留，无需迁移设置或设计稿。

### 13.2 Tomo 统一入口与 Mac 桌面端（v0.8.0）

用户希望通过同一官网访问组件库和桌面软件。UI Stacks 的基础控件、外观与动效沿用原方案。网站主品牌、Mac 安装包分发和可编辑画板预览属于 Tomo 的产品功能。

- `apps/web/public/brand/Tomo-UI-{Light,Dark}.svg` 保留文件名及兔子图形，字标统一为 Tomo。`index.html`、`src/components/{brand-kit,Shell,SearchDialog}.tsx`、`src/pages/HomePage.tsx` 和 `src/styles/{app,home}.css` 同步调整。CLI 与组件包的调用名称保持不变。
- `src/catalog.ts`、`src/main.tsx`、`public-redirects.txt` 与 `scripts/pack-oss-bundle.mjs` 接入外网 `/desktop`、内网 `#/desktop`。桌面页使用 `public/tomo-mac.webp`，与工作台共用 `src/components/WorkbenchBoards.tsx` 和 `src/styles/board.css`。仅打开对应页面时加载画板。预览链接可通过 `?board=07` 打开指定画板，无效编号回到 05。
- `src/pages/DesktopPage.tsx`、`src/styles/desktop.css` 与 `src/desktop-release.ts` 按 `public/releases/latest.json` 中的 stable 和 beta 清单提供下载。仅接受本站 releases 目录下明确列出的 macOS 包。同一架构优先使用 DMG。两个通道均未发布时展示预览与发布状态，读取失败时可重试。官网与 CLI 版本独立于桌面版本。正式分发前需另行核验安装包签名、公证、托管路径和发布白名单。
- 外网安装包由 `apps/web/desktop-releases.json` 指定。使用独立的版本号、构建号、架构和 SHA-256 摘要前缀命名 DMG。将首次发布的文件放在 `.artifacts/releases/beta/` 或 `.artifacts/releases/stable/`。只将公开清单纳入版本控制。普通与离线构建继续使用空清单。
- `scripts/desktop-artifacts.mjs` 和 `apps/web/vite.config.ts` 校验包长度和完整 SHA-256，生成同源附件和禁缓存清单。后续公开构建若本地缺包，从同一官网原路径恢复，任何校验失败均中止。下载页展示最低系统版本、架构、大小、校验值和未公证提示。上线后用 `node scripts/verify-public-web.mjs --live` 点击下载并复核实际文件。撤回时将对应通道的 latest 恢复为空或上一已验证版本，重新构建并验证清单。
- 按 13.1 的顺序构建并回归。补跑 `pnpm test` 覆盖清单格式及路径校验，`verify-brand.mjs`、`verify-web.mjs` 和 `verify-public-web.mjs` 检查双语导航、直达刷新、切换画板、无安装包、异常重试与模拟双通道。回退时将站点入口、字标、页面路由及资源清单一起恢复至 v0.7.1。已保存设计稿与用户外观设置无须变更。

## 14. npm Scope 迁移至 `@tomo-design/*`

### 原因与范围

- 无前缀 `tomo` 已被 npm 上的旧包（`tomo@1.0.0-alpha.3`）占用，且 `@tomo-inc/tomo-ui` 亦已被同名设计系统占用，存在品牌与检索混淆风险。
- 已外网核验 npm Organization `@tomo-design` 处于可用/已占位状态（`/-/org/tomo-design/package` 返回 HTTP 200 `{}`，子包均未发布）。
- 本次统一将工作区内 9 个包的 npm Scope 由 `@tomo-ui/*` 迁移至 `@tomo-design/*`：`tokens`、`motion`、`ui`、`blocks`、`templates`、`cape-adapter`、`registry`、`mcp`、`web`，并同步更新源码导入、目录依赖声明、测试、构建脚本（含 `scripts/build-brand.mjs` 的正则与过滤规则）、样式入口及 `README.md`。

### 暂不调整的边界

- 保持各包 `"private": true`（未执行 `npm publish`）；后续正式发包前需在登录态补齐 `publishConfig` / `repository` / `license` 等元信息。
- 保留现有 CLI 二进制名（`tomo-ui`）、MCP bin（`tomo-ui-mcp`）、`localStorage`/`sessionStorage` 键名（`tomo-ui-appearance`、`tomo-ui-language`、`tomo-ui-friend-preview`）、样式文件名 `packages/tokens/styles/tomo-ui.css`（通过 `@tomo-design/tokens/styles/tomo-ui.css` 导出）以及 Registry 示例域名 `https://tomo-ui.dev/r/...`（`tomo-design.dev` 尚未配置 DNS，待正式域名确定后再切换）。
- 仓库公开地址目标为 `https://github.com/tomo-design-team/ui`（已同步更新 `cli/go.mod` 与 `scripts/build-registry.ts`），开源协议对齐 `nazmijavier/uistacks` 采用纯 MIT License（新增 `LICENSE` 与 `CONTRIBUTING.md`）。
- 不修改相邻 `../tomo` 仓库。

### 文件、验收与回退

- 涉及 `package.json`、`apps/web/**`、`packages/{tokens,motion,ui,blocks,templates,cape-adapter,registry,mcp}/**`、`scripts/{build-brand.mjs,build-registry.ts,cape-showcase-entry.tsx,verify-brand-cli.mjs,verify-web.mjs}`、`pnpm-lock.yaml` 与 `README.md`。
- 运行 `pnpm install` 刷新工作区锁文件后，执行 `pnpm --filter @tomo-design/tokens check:styles`、`pnpm build`、`pnpm typecheck`、`pnpm test`、`pnpm test:cli`、`pnpm verify:cli`、`pnpm build:tomo`、`pnpm build:oss` 与 `pnpm verify:web`。
- 如需回退，直接恢复本次提交前的工作区改动（基线 `917008f`）并重新执行 `pnpm install && pnpm build`。

## 15. 组件贡献与 Agent 投稿

沿用 UI Stacks 的单项 PR 和 MIT 授权习惯。Tomo UI 增加跨项目复用时的查重、脱敏、目录注册、可选离线预检及 MCP 投稿指引，方便维护者按条目标识和使用场景审核改动。无需提供私有项目名称。组件运行时不采集使用数据。

- `AGENTS.md`、`README.md` 和官网 `apps/web/src/pages/{DocsPage,CliGuide}.tsx` 指向投稿步骤。`CONTRIBUTING.md` 说明源文件位置与验证方式，`.github/PULL_REQUEST_TEMPLATE.md` 收集使用场景、兼容性与验证结果。
- `packages/mcp/skills/tomo-ui/SKILL.md` 是 Agent 投稿步骤的来源。`packages/mcp/src/{skills,llms}.ts` 注册并提示 `contribute` 主题，`mcp.test.ts` 验证 MCP 调用与章节边界。默认生成本地补丁和 PR 草稿，上传、推送和开 PR 以用户授权为准。
- 执行 `pnpm build:packages && pnpm build:registry && pnpm typecheck && pnpm test`，公开构建另验 `pnpm build:public` 与 `pnpm verify:public:web`。如需回退，一起撤回投稿入口、主题注册、模板和对应测试，重新构建并重启 MCP。现有组件与离线包格式无需迁移。

## 16. GitHub 贡献看板

为追踪跨项目回流的组件，Tomo UI 增加公开仓库的贡献统计、PR 关联和投稿入口。扩展范围是官网与 GitHub 数据接入，沿用 UI Stacks 对齐的基础控件、主题变量和动效。官网组合已有的 StatCard、SegmentedControl、MetricTrendChart 和品牌插画，英文首页在窄平板上缩小导航间距和字号，以容纳新增入口。

- 为方便访客从任意页面查看源码，`apps/web/src/components/Shell.tsx` 在语言切换旁常显 GitHub 图标，使用中英文提示，在新标签页打开公开的 `tomo-design-team/ui` 仓库。`apps/web/src/styles/{app,home}.css` 调整窄屏间距，英文窄平板在首页和下载页保留语言文字、收起语言图标。`scripts/verify-public-web.mjs` 检查链接和布局。回退时移除该链接、对应样式及断言，贡献看板仍可独立使用。
- `apps/web/src/{main.tsx,catalog.ts,contributions.ts,pages/ContributionsPage.tsx,styles/contributions.css,styles/home.css}` 与 `apps/web/public-redirects.txt` 提供中英文入口、直达与刷新。按 UTC 日聚合提交与新建 PR，按当前状态分类，目录统计直接读三个 catalog。贡献指南、PR 模板和 Agent Skill 约定单个 kind 和 slug。
- `wrangler.jsonc` 与 `worker/contributions.ts` 在外网站点增加只读同源接口，限定公开 UI 仓库。只保留活动标识、日期、可展示的标题和账号、PR 状态及有效的模板字段。通过 `scripts/public-text.mjs` 与公开构建共用文本检查。由 `scripts/snapshot-contributions.mjs` 和 `apps/web/vite.config.ts` 提供可选的构建快照。静态离线版本不请求接口。
- 为避免 GitHub 拒绝共享出口的匿名请求，`.github/workflows/contributions.yml` 由主分支推送、PR 状态或内容变化及每日定时任务触发。仅运行受信任的主分支脚本，将清洗后的 JSON 发布到独立的 `contribution-data` 分支。Worker 优先读此文件。回退时可停用该工作流，保留已有统计历史。
- 运行 `pnpm typecheck`、`pnpm test` 与 README 中的外网构建和校验，部署后用 `node scripts/verify-public-web.mjs --live` 核验。回退时一起恢复前一版静态站点和 Worker 配置，无需迁移用户数据或变更 GitHub 权限。
