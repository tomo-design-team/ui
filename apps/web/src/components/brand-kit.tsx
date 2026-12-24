import type { ComponentPropsWithoutRef } from 'react'
import { brandUrl } from './brand-url'

export const art = {
  glass: brandUrl('A-Glass.webp'),
  studio: brandUrl('B-Studio.webp'),
  designer: brandUrl('Designer.webp'),
  developer: brandUrl('Developer.webp'),
  explorer: brandUrl('Explorer.webp'),
  music: brandUrl('Music.webp'),
  creator: brandUrl('Creator.webp'),
  dreamer: brandUrl('Dreamer.webp'),
  agent: brandUrl('Agent.webp'),
  empty: brandUrl('Empty.webp'),
  search: brandUrl('Search.webp'),
  lightLogo: brandUrl('Tomo-UI-Light.svg'),
  darkLogo: brandUrl('Tomo-UI-Dark.svg'),
  logo: brandUrl('Tomo-Logo.svg'),
  icon: brandUrl('tomo.svg'),
}
const portraits = [
  ['classic', 'glass', '01-classic.webp', '经典 Tomo', '耳朵一折，准备开工。', 'Classic Tomo', 'One ear folded, ready to work.'],
  ['designer', 'designer', '02-designer.webp', '设计师', '先画一笔，看看会发生什么。', 'Designer', 'Draw a line and see where it leads.'],
  ['developer', 'developer', '03-developer.webp', '开发者', '把画板上的想法变成现实。', 'Developer', 'Turn an idea on the canvas into a working app.'],
  ['explorer', 'explorer', '04-explorer.webp', '探险家', '到画布边缘，找找新的可能。', 'Explorer', 'Find out what lies beyond the canvas.'],
  ['music', 'music', '05-music.webp', '音乐迷', '戴上耳机，找到自己的节奏。', 'Music fan', 'Headphones on. Find your rhythm.'],
  ['creator', 'creator', '06-creator.webp', '创作者', '今天，给灵感多添一点颜色。', 'Creator', 'Give your next idea a little more color.'],
  ['assistant', 'agent', '07-assistant.webp', 'AI 助手', '你来定方向，我来试几种可能。', 'AI assistant', 'Pick a direction and I’ll try a few ideas.'],
  ['reviewer', 'search', '08-reviewer.webp', '评审员', '放大看看，细节里有惊喜。', 'Reviewer', 'Zoom in. There’s more in the details.'],
  ['dreamer', 'dreamer', '09-dreamer.webp', '梦想家', '先睡一觉，明天接着做梦。', 'Dreamer', 'A little rest, then back to dreaming.'],
] as const

export const friends = portraits.map(([id, scene, file, name, line, nameEn, lineEn]) => ({
  id, scene, src: brandUrl(file), thumbnail: brandUrl(file, true), name, line, nameEn, lineEn,
}))
const scenes = {
  glass: '跃出蓝色玻璃画框的 Tomo',
  studio: '画笔下的 Tomo',
  designer: '戴贝雷帽的 Tomo 在玻璃画板上作画',
  developer: '戴圆眼镜的 Tomo 使用笔记本电脑',
  explorer: '背着行囊的 Tomo 举起指南针',
  music: '戴着耳机的 Tomo 随音乐起舞',
  creator: '脸上沾着颜料的 Tomo 拿着画笔和调色板',
  dreamer: '戴星星睡帽的 Tomo 在云上熟睡',
  agent: '戴着透明目镜的 Tomo 托起蓝色方块',
  empty: 'Tomo 从透明蓝色项目文件夹探出头',
  search: 'Tomo 透过蓝色放大镜寻找线索',
}

type ImageProps = Omit<ComponentPropsWithoutRef<'img'>, 'src' | 'srcSet' | 'children'>
export type TomoFriend = (typeof friends)[number]['id']
export type TomoScene = keyof typeof scenes

export function TomoAvatar({
  friend = 'classic', shape = 'circle', size = 40, style, ...props
}: ImageProps & { friend?: TomoFriend; shape?: 'circle' | 'square'; size?: number }) {
  const portrait = friends.find((item) => item.id === friend) ?? friends[0]
  return (
    <img src={size <= 48 ? portrait.thumbnail : portrait.src} alt={portrait.name} width={size} height={size}
      style={{ objectFit: 'cover', borderRadius: shape === 'circle' ? '50%' : '24%', ...style }} {...props} />
  )
}

export function TomoIllustration({ scene, ...props }: ImageProps & { scene: TomoScene }) {
  return <img src={art[scene]} alt={scenes[scene]} {...props} />
}

export function TomoLogo({
  mode = 'light', mark = false, ...props
}: ImageProps & { mode?: 'light' | 'dark'; mark?: boolean }) {
  return <img src={mark ? art.logo : mode === 'dark' ? art.darkLogo : art.lightLogo}
    alt="Tomo UI" width={mark ? 32 : 145} height={32} {...props} />
}
