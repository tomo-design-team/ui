import { categoryZh, descriptionEn } from './metadata-en'
import { UI_COMPONENT_CATALOG } from '@tomo-design/ui'
import { BLOCK_CATALOG } from '@tomo-design/blocks'
import { TEMPLATE_CATALOG } from '@tomo-design/templates'

export const docs = [
  { slug: 'introduction', name: '介绍', description: '设计系统与接入方式', nameEn: 'Introduction', descriptionEn: 'Design system and integrations' },
  { slug: 'installation', name: '安装', description: 'React 19、Tailwind CSS v4 与 Registry', nameEn: 'Installation', descriptionEn: 'React 19, Tailwind CSS v4 and the registry' },
  { slug: 'theming', name: '主题与外观', description: 'Look、颜色、壁纸、动效与 CSS 变量', nameEn: 'Theming', descriptionEn: 'Looks, colors, wallpapers, motion and CSS variables' },
  { slug: 'mobile', name: '移动适配规范', description: '底部导航、容器断点、安全区、表单与后台刷新', nameEn: 'Mobile design', descriptionEn: 'Bottom navigation, breakpoints, safe areas, forms and background updates' },
  { slug: 'tomo', name: '.tomo 设计稿', description: '可编辑画板、设计变量校验与 MCP 写入', nameEn: '.tomo designs', descriptionEn: 'Export editable frames, validate tokens and write to Tomo with MCP' },
  { slug: 'ai', name: 'AI 工作流', description: 'MCP Server 与 Agent Skill', nameEn: 'AI workflows', descriptionEn: 'MCP server, agent skill and Tomo brand assets' },
  { slug: 'cli', name: 'CLI 与贡献', description: '离线获取 Tomo IP 素材、组件与 Blocks，校验源码与打包设计稿', nameEn: 'CLI and contributions', descriptionEn: 'Offline Tomo IP assets, components, blocks, source checks and design archives' },
]
export const primaryLinks = [
  ['/components', '组件', 'Components'],
  ['/blocks', '区块', 'Blocks'],
  ['/templates', '模板', 'Templates'],
  ['/docs', '文档', 'Docs'],
  ['/docs/cli', 'CLI', 'CLI'],
  ['/desktop', '桌面端', 'Desktop'],
  ['/contributions', '贡献', 'Contributions'],
]
export const exploreLinks = [
  ['/workbench', '工作台', 'Workbench'],
  ['/playground', '实验室', 'Playground'],
  ['/friends', '角色', 'Friends'],
  ['/assistant', '助手', 'Assistant'],
]
export const navigation = [...primaryLinks, ...exploreLinks]
export const catalogs = {
  components: UI_COMPONENT_CATALOG,
  blocks: BLOCK_CATALOG,
  templates: TEMPLATE_CATALOG,
}
export type Kind = keyof typeof catalogs
export type Entry = (typeof catalogs)[Kind][number]
export const searchIndex = Object.entries({ ...catalogs, docs }).flatMap(([kind, items]) => {
  const [, section, sectionEn] = navigation.find(([path]) => path === '/' + kind)!
  return items.map((item) => ({
    name: item.name,
    nameEn: 'nameEn' in item ? item.nameEn : item.name,
    path: '/' + kind + '/' + item.slug,
    section,
    sectionEn,
    terms: [
      item.slug === 'cli' ? 'tomo-brand logo TomoAvatar TomoIllustration TomoLogo' : '',
      item.slug, item.name, item.description, section, sectionEn,
      'nameEn' in item ? item.nameEn + ' ' + item.descriptionEn : descriptionEn(item),
      'category' in item ? item.category + ' ' + categoryZh(item.category) : '',
      'keywords' in item ? item.keywords.join(' ') : '',
    ].join(' ').toLowerCase(),
  }))
}).concat(
  { name: '贡献看板', nameEn: 'Contributions', path: '/contributions', section: '社区', sectionEn: 'Community', terms: '贡献看板 贡献者 统计 投稿 提交 合并 趋势 组件 回流 github pr commits pull requests contributors contributions dashboard community' },
  { name: 'Tomo Friends', nameEn: 'Tomo Friends', path: '/friends', section: '角色', sectionEn: 'Friends', terms: 'tomo friends tomo-friends 角色 头像 品牌 兔子 ip avatar 空工作区 搜索无结果 empty no results' },
  { name: 'Tomo 助手', nameEn: 'Tomo Assistant', path: '/assistant', section: '演示', sectionEn: 'Demo', terms: 'tomo assistant tomo-assistant agent ai 助手 审阅 代码 图表 运行示例 review chart' },
  { name: '外观实验室', nameEn: 'Appearance playground', path: '/playground', section: '实验室', sectionEn: 'Playground', terms: 'playground 实验室 主题 风格 外观 对照 standard glass studio compare theme styles tokens' },
  { name: '桌面端下载', nameEn: 'Tomo for Mac', path: '/desktop', section: '下载', sectionEn: 'Download', terms: 'tomo for mac macos desktop app apple silicon intel installer download 桌面端 桌面版 客户端 安装包 下载' },
  { name: 'Tomo 工作台', nameEn: 'Tomo Workbench', path: '/workbench', section: '设计稿', sectionEn: 'Design', terms: '.tomo workbench 工作台 设计稿 画板 浅色 深色 组件 项目库 字体 变量 区域批注 设置 头像 下载 design boards download' },
)
