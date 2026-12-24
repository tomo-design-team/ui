# Tomo UI 工作约定

- 默认中文，先给结论和必要证据。
- 默认严格对齐基准：在未明确确认新方案前，基础组件、Token、动效与交互细节一律先查证并严格对齐 `https://uistacks.dev/`，不得无依据偏离。
- 偏离与扩展必须建档：凡经确认在 `uistacks.dev` 之外新增的能力、视觉调整或 Tomo 专属扩展，必须同步补充到 [docs/uistacks-alignment-extensions.md](docs/uistacks-alignment-extensions.md)（写清原因、与 `uistacks.dev` 的精确差异、涉及文件与后续迭代/回退口径）。
- `tomo-ui` 是独立设计系统仓库，不直接修改相邻 `../tomo` 仓源码。
- 单源真相：Design Tokens / 9 维外观引擎集中在 `packages/tokens`，动效集中在 `packages/motion`，基础组件集中在 `packages/ui`，业务组合在 `packages/blocks`，完整模板在 `packages/templates`。
- `packages/cape-adapter` 负责把 React 组件/Block/Template 预渲染为符合 Cape / Tomo 规范的独立可编辑 HTML/CSS 与 `.cape` ZIP 包（无 `<script>`、无外部 CSS/图片、保留 `data-name`、所有 Token 值满足 Tomo `validateTokenCollection`）。
- 官网（`apps/web`）、shadcn Registry（`packages/registry`）和 MCP Server（`packages/mcp`）必须消费真实的组件元数据清单元，不手写漂移副本。
- 禁止写入或回显任何私有 Token/凭据。

## 向 Tomo UI 贡献组件

- 用户提出回流、投稿或向 Tomo UI 提 PR 时，先读 [贡献指南](CONTRIBUTING.md) 和 [Agent 投稿步骤](packages/mcp/skills/tomo-ui/SKILL.md#contribute)。已接入 MCP 时可调用 `get_skill({"topic":"contribute"})`。普通业务开发无需发起投稿。
- 先在目录中查重。改进已有组件沿用原 slug，每次聚焦一个可复用改动。用合成数据重现，去掉业务代码、私有依赖和敏感信息。按指南更新源码、导出、目录、示例和测试，记录已通过、失败和未运行的检查。
- 按 [PR 模板](.github/PULL_REQUEST_TEMPLATE.md) 准备本地补丁和说明。核对公开范围、MIT 授权、差异及附件。仅在用户已授权相应操作和目标时，才推送分支、上传附件或向 `tomo-design-team/ui` 的 `main` 提交 PR。
