// Offline brand bundles are independent of the shadcn registry.
export const brandCatalog = [
  {
    slug: 'tomo-brand',
    name: 'Tomo Brand',
    description: '品牌 Logo、9 款头像、11 张插画和 React 图片组件，含全部角色大图。',
    descriptionEn: 'Logo, 9 avatars, 11 illustrations and React image components, including artwork for every character.',
    entry: 'index.ts',
    source: 'components/brand-kit.tsx',
    keywords: ['素材', '主视觉', '角色大图', 'TomoAvatar', 'TomoLogo', 'TomoIllustration', 'avatar', 'illustration', 'WebP', 'SVG'],
  },
  {
    slug: 'tomo-friends',
    name: 'Tomo Friends',
    description: '角色头像选择器、空工作区和项目搜索示例，包含品牌素材。',
    descriptionEn: 'Avatar picker, empty workspace and project search examples, plus the full brand kit.',
    entry: 'TomoFriends.tsx',
    source: 'pages/FriendsPage.tsx',
    style: 'styles/friends.css',
    keywords: ['avatar', 'empty', 'search', '无结果', '还原'],
  },
  {
    slug: 'tomo-assistant',
    name: 'Tomo Assistant',
    description: '助手欢迎页、趋势图和变更审批演示，包含品牌素材。',
    descriptionEn: 'Assistant welcome screen, trend chart and approval flow, plus the full brand kit.',
    entry: 'TomoAssistant.tsx',
    source: 'pages/AssistantPage.tsx',
    style: 'styles/assistant.css',
    keywords: ['agent', 'AI', '审阅', 'approval', '图表'],
  },
] as const
