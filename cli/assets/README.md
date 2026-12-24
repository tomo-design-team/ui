在仓库根目录运行 `pnpm build:cli`，从组件清单、官网品牌素材和工作台工程生成 `catalog.json.gz`、`brand.json.gz`、`workbench.tomo.gz` 与 `workbench.cape.gz`。Go 编译器将它们嵌入各平台的可执行文件。离线使用时无需安装 Node.js 或 Go。

`tomo-ui list --kind brand` 可查看品牌包。只有 `show` 和 `add` 指定品牌包时才会解压图片。运行 `tomo-ui add tomo-brand` 可在新目录中取得组件源码与 `assets/` 下的 WebP 和 SVG 原文件。
