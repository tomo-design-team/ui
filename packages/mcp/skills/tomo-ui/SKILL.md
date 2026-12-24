---
name: tomo-ui
description: Use when composing React interfaces from the Tomo UI registry, preparing a contribution to Tomo UI, adding Tomo IP artwork, avatars, logos or brand demos, choosing appearance and motion, or exporting editable .tomo designs.
---

# Tomo UI

## Core

Start with the user's primary action, the data it acts on and the viewport. Call match_screen with the task and content, then search_components with a category or look to narrow the results. Choose a template for page structure, a block for a workflow and a component for one control. Use get_template, get_block or get_component with includeCode to check the actual API and dependencies. Keep local changes when installing through install_command. Inspect the registry URL and target files before running the returned command.

Use semantic buttons and labelled inputs. Keep focus visible and provide a keyboard path through dialogs, menus and dismissal. Specify empty, loading, error and populated states with realistic content. Reuse an existing block before assembling a duplicate.

For Tomo IP artwork or React brand components, read `get_skill({topic:"brand"})` and search with `kind:"brand"`. Use `get_brand` for these bundles.

## Theming

Read the item's x-tomo metadata for supported looks, default size and props. Resolve the appearance once at the screen boundary. Start with standard, glass or studio, choose light or dark mode, then set accent, backdrop, size, radius, font, contrast and motion. Use opaque for a solid fallback. Let child controls inherit the resolved variables. Test long translated labels and keyboard focus in both modes.

Keep semantic color, spacing and typography in the token collection. Reference a shared value by name, such as {color.ink}, and override only the values that change by theme. Use var(--color-ink) in CSS. Validate the collection before rendering and check that every theme resolves without missing references or cycles.

## Glass

Give the canvas one backdrop. Use regular material for content, inset for recessed fields and floating for overlays. Reserve solid surfaces for content that needs consistent contrast. Avoid nested blur on every row. Check fine text against the brightest and darkest parts of the backdrop.

For Glass, set `transparency` to an integer from 0 to 50, or use `null` to follow the recommended value for the current mode and contrast. The percentage measures background visibility through the panel. At 0 the panel is solid. Apply it to the material so the text stays opaque. Respect `opaque` and the user's reduced transparency preference.

Test opaque and high contrast together. Keep borders visible when transparency is disabled. Use the item's motionSpec, preserve focus through transitions and turn off large movements in reduced motion mode. Static exports should show a settled, readable state.

## Brand

用 `search_components({query:"",kind:"brand"})` 列出可用品牌包。可以用 `TomoAvatar`、`designer`、`头像` 等关键词缩小范围。先调用 `get_brand({slug:"tomo-brand"})` 查看版本、修订、依赖和文件清单，再按清单中的原始大小写传入 `path`。

- 需要设计师头像时，调用 `get_brand({slug:"tomo-brand",path:"assets/02-designer.webp"})`。对应的透明大图用 `get_brand({slug:"tomo-brand",path:"assets/Designer.webp"})`。MCP 返回单张原图，`image` 块的 `mimeType` 标示格式，`data` 为 Base64。SVG 和 WebP 都可单独使用。
- 查看组件参数时，调用 `get_brand({slug:"tomo-brand",path:"components/brand-kit.tsx"})`。文本响应中的 `content` 是 UTF-8 源码。读取源码不会执行脚本、下载依赖或写入文件。
- 需要完整示例时，选 `tomo-friends` 的头像选择、空工作区和搜索，或 `tomo-assistant` 的欢迎页、图表和审批。两者已包含品牌组件和图片。TomoFriends 在 `accent`、`look` 或 `mode` 改变时依次预览九个角色，同时改多项只前进一位，已使用的头像与预览分开保存。通过 `get_brand` 读取包内的 `TomoFriends.md` 或 `TomoAssistant.md`，按指南补齐依赖并从同名 TSX 入口默认导入。示例支持 `locale="zh-CN"`（默认）和 `locale="en"`。示例数据和审批状态仅供本地演示。

`install_command({slug:"tomo-brand"})` 只生成 Go CLI 命令。确认目标目录后运行 `./tomo-ui add tomo-brand`，默认创建同名新目录，已有目录可改用 `--out ./my-brand` 指定另一新目录。保留相对路径和 `assets/`，在 React 项目里这样使用组件。

```tsx
import { friends, TomoAvatar, TomoIllustration, TomoLogo } from './tomo-brand'

export function Welcome({ mode, index = 1 }: { mode: 'light' | 'dark', index?: number }) {
  const friend = friends[index] ?? friends[0]
  return <>
    <TomoLogo mode={mode} />
    <TomoAvatar friend={friend.id} size={48} />
    <TomoIllustration scene={friend.scene} width={240} />
  </>
}
```

Logo 跟随宿主明暗模式。角色头像和大图分别用 `friend.src` 和 `art[friend.scene]` 取原图地址。按当前语言提供替代文字，纯装饰图用 `alt=""`。使用 CLI 下载完整品牌包。品牌包名不适用于 shadcn 地址或画板导出。源码仓首次使用或更新品牌后，在仓根运行 `pnpm build:cli` 并重启 MCP 服务。

## Mobile

### 按可用宽度选择导航

ResponsiveWorkspace 以容器宽度为准。小于 780px 时在内容下方显示底栏，达到 780px 时切换为侧栏。分屏或嵌入面板时，即使浏览器很宽，也要给窄容器保留移动布局。任一宽度只显示一套主导航，隐藏的入口不能进入键盘焦点序列。

底栏建议放 3–5 个常用目的地，其他操作放在对应页面内。侧栏与 MobileTabBar 共用导航项、当前页标识和跳转函数。跨断点时保留选中页、筛选条件和未提交的表单内容。

### 触控、键盘与安全区

每个导航项的触控范围至少为 44 × 44 CSS 像素。图标配短标签，当前项使用 `aria-current="page"`，并提供可见的选中态和键盘焦点。放大文字时仍可辨认每个入口，完整名称应可供读屏软件读取。

MobileTabBar 默认在文档流中，已计入底部安全区。全屏页面用 `viewport-fit=cover`，给内容区设置 `min-height: 0` 和独立纵向滚动，把底栏放在滚动区外。若自行固定底栏，按其实际高度为末行和滚动定位留白，避免重复计算安全区。

### 列表、筛选与表单

窄屏先显示标题、状态和主要操作。表格可改为带字段名的单列记录。必须横向对照时，只让表格区域横向滚动。长名称、路径和连续编号要能换行或查看全文。次要筛选可收起，收起后仍提示已生效的条件，并提供清除入口。

表单在窄屏按单列排布。标签持续可见，错误紧邻对应输入框。软键盘弹出后，焦点和提交按钮都能滚动到可见位置。对话框关闭后将焦点还给触发按钮。

### 后台更新保持画面稳定

首次加载时给内容预留空间。轮询和返回前台时保留已有内容，用稳定标识更新变化的行。后台请求期间不要插入加载图标、禁用刷新按钮或重建整页。手动刷新可让原图标在原位旋转。失败时保留上次数据，标明更新失败并提供重试。

长任务使用 StepPipeline 的 `pulse={false}` 保持当前步骤常亮。在减少动态效果模式下关闭非必要动画，状态变化用文字说明。

### 验收步骤

在 320px、390px、768px 和 1440px 宽度检查页面，用 779px 和 780px 的容器验证导航切换。逐项点击并用键盘切换，确认主导航只有一个当前项，页面没有横向溢出，最后一条记录可完整滚到视野内。

分别检查浅色、深色、减少动态效果和 200% 文字缩放。用长文本、空列表、失败重试和慢响应复测。连续观察两次自动刷新，比较请求前、中、后的控件位置、尺寸和透明度。用真机核对软键盘和底部安全区。

## Tomo sync

On a component, block or template detail page, choose **Export .tomo** to save the displayed design. For the full workbench, run `./tomo-ui workbench` in a new directory, then `./tomo-ui check tomo Tomo-Workbench.tomo`.

If your MCP catalog provides a preview or renderer for an entry, call `export_tomo_archive` with a new `.tomo` output path. Set `target: "tomo"` on the frame. Check `audit.ok`, page and frame counts, named layers and token references. Use inline CSS, local SVG and `data-name` on editable layers. Keep scripts, event handlers, external fonts and network images out of the frame.

For an open Tomo project, choose **Copy MCP** in the detail page’s **.tomo designs** section. Inspect the destination, existing themes, frame ID and revision before applying the copied plan. Merge project tokens before calling `set_tokens`, then use `write_html` for the selected frame.

## Contribute

When asked to share an improvement, prepare one focused change for [tomo-design-team/ui](https://github.com/tomo-design-team/ui) on `main`. Read its `CONTRIBUTING.md`. Keep the patch and PR draft local by default. Only push, upload files or open a PR with explicit authorization for that action and destination.

1. **Find the closest item.** Describe the reusable behavior without project details. Use `match_screen` and `search_components` or search the source catalogs directly. Compare props and dependencies. Keep the existing slug for an improvement. For a new item, explain the gap and choose a unique kebab-case slug.
2. **Extract a small example.** Move product decisions into props and callbacks. Use synthetic data and semantic tokens from `@tomo-design/tokens`. Remove private dependencies, internal URLs, credentials, external scripts and restricted assets from code, examples and screenshots. Confirm the contributor can share the result under the MIT License.
3. **Choose a contribution path.**
   - In the UI repo, use `packages/ui/src` for components, `packages/blocks/src` for workflows and `packages/templates/src` for pages. Update the owning package's `index.ts` exports and `catalog.ts` metadata as needed. Add a demo or regression test. Regenerate the registry from source with `pnpm build:packages && pnpm build:registry && pnpm typecheck && pnpm test`.
   - For an offline handoff, check one sanitized TSX file with `./tomo-ui check component MyButton.tsx --name my-button`. Use `./tomo-ui pack component MyButton.tsx --name my-button` only if a local ZIP is needed. Substitute the actual kind (`component`, `block` or `template`), filename and slug. The ZIP contains the original file and a manifest. Document any local imports separately.
4. **Verify the rendered example.** Exercise light and dark modes, narrow widths, keyboard focus and `prefers-reduced-motion`. For stateful controls, check loading, empty, failure and recovery where applicable. Static checks do not test rendering.
5. **Draft the PR.** Follow `.github/PULL_REQUEST_TEMPLATE.md`. Keep one kind and one kebab-case slug on separate lines, e.g. `- **Kind** component` and `- **Slug or name** button`, so the [contributions dashboard](https://tomo.kenvoai.com/contributions) can match the entry. Include the anonymized use case, changes to props or dependencies, a usage example and sanitized evidence. List passed, failed and unrun checks separately. Review the exact diff and attachments for private data before sharing.

## Verify

Review the actual rendered screen at the requested dimensions, narrow widths and increased text size. Check clipping, tab order, visible focus, accessible names, contrast and reduced motion. Exercise success, failure and retry with realistic data. Verify that dialogs return focus to their trigger.

For export, compare page and frame counts, viewport sizes, CSS references and theme overrides after unpacking. Open an isolated copy, edit a named layer, save and reopen it. Report what was tested and what still requires the host. A successful ZIP round trip alone does not establish visual fidelity.
