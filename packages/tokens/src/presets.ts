import type { AccentDefinition, BackdropDefinition, ColorMode, PresetOption } from './types.js'
export const ACCENT_PRESETS: AccentDefinition[] = [
  {
    key: 'blue',
    name: 'Blue',
    swatch: '#1e6af1',
  },
  {
    key: 'violet',
    name: 'Violet',
    swatch: '#6d55d6',
    light: {
      '--select': '#6d55d6',
      '--select-soft': '#f3f0fe',
      '--select-text': '#5640bd',
      '--series-1': '#6d55d6',
      '--select-line': '#5640bd33',
    },
    dark: {
      '--select': '#7660e0',
      '--select-soft': '#251f44',
      '--select-text': '#b8a9ff',
      '--series-1': '#9585f2',
      '--select-line': '#b8a9ff33',
    },
  },
  {
    key: 'teal',
    name: 'Teal',
    swatch: '#0f9488',
    light: {
      '--select': '#0f9488',
      '--select-soft': '#e8f7f4',
      '--select-text': '#0b7268',
      '--series-1': '#0f9488',
      '--select-line': '#0b726833',
    },
    dark: {
      '--select': '#13a395',
      '--select-soft': '#0f2b28',
      '--select-text': '#5fdcc8',
      '--series-1': '#2cc4b2',
      '--select-line': '#5fdcc833',
    },
  },
  {
    key: 'orange',
    name: 'Orange',
    swatch: '#e5620f',
    light: {
      '--select': '#e5620f',
      '--select-soft': '#fff1e7',
      '--select-text': '#b84a05',
      '--series-1': '#e5620f',
      '--select-line': '#b84a0533',
    },
    dark: {
      '--select': '#ea6a18',
      '--select-soft': '#3a1f0e',
      '--select-text': '#ffab76',
      '--series-1': '#f5884a',
      '--select-line': '#ffab7633',
    },
  },
  {
    key: 'rose',
    name: 'Rose',
    swatch: '#db3a6e',
    light: {
      '--select': '#db3a6e',
      '--select-soft': '#fdedf2',
      '--select-text': '#b72355',
      '--series-1': '#db3a6e',
      '--select-line': '#b7235533',
    },
    dark: {
      '--select': '#e0467a',
      '--select-soft': '#3a1424',
      '--select-text': '#ff9bbd',
      '--series-1': '#f0709a',
      '--select-line': '#ff9bbd33',
    },
  },
  {
    key: 'graphite',
    name: 'Graphite',
    swatch: '#3f3f46',
    light: {
      '--select': '#3f3f46',
      '--select-soft': '#f0f0f2',
      '--select-text': '#27272a',
      '--series-1': '#3f3f46',
      '--select-line': '#27272a33',
    },
    dark: {
      '--select': '#85858f',
      '--select-soft': '#2c2c30',
      '--select-text': '#e4e4e7',
      '--series-1': '#c8c8cd',
      '--select-line': '#e4e4e733',
    },
  },
]
export const BACKDROP_PRESETS: BackdropDefinition[] = [
  {
    key: 'plain',
    name: 'Plain',
    css: '',
  },
  {
    key: 'dawn',
    name: 'Dawn',
    css: 'radial-gradient(70% 55% at 85% 100%, rgba(255,214,190,.9), transparent), linear-gradient(180deg, #c3d3f6 0%, #d9d6f4 40%, #efd9e6 72%, #fbe4d8 100%)',
    swatch: 'linear-gradient(135deg, #adc4f4 0%, #d4ccf4 48%, #f8cfb8 100%)',
  },
  {
    key: 'lagoon',
    name: 'Lagoon',
    css: 'radial-gradient(60% 50% at 10% 100%, rgba(186,236,222,.9), transparent), linear-gradient(170deg, #a9d8ea 0%, #c8e7ef 40%, #e4f2f4 75%, #f4f8f9 100%)',
    swatch: 'linear-gradient(135deg, #7ec6e3 0%, #aee2e8 52%, #a8e8d6 100%)',
  },
  {
    key: 'dusk',
    name: 'Dusk',
    css: 'radial-gradient(85% 60% at 50% 112%, #f4a074 0%, #eba7c6 32%, rgba(235,167,198,0) 72%), linear-gradient(180deg, #8f9fe6 0%, #aaa6e6 38%, #d6b6e0 70%, #f0c2cf 100%)',
    swatch: 'linear-gradient(135deg, #8293e4 0%, #c79fd9 52%, #f49b72 100%)',
  },
  {
    key: 'mist',
    name: 'Mist',
    css: 'radial-gradient(60% 50% at 80% 0%, rgba(255,255,255,.8), transparent), linear-gradient(180deg, #cfd5dc 0%, #e2e6ea 55%, #eef0f2 100%)',
    swatch: 'linear-gradient(135deg, #adb7c4 0%, #cdd4dd 52%, #e6eaef 100%)',
  },
  {
    key: 'meadow',
    name: 'Meadow',
    css: 'radial-gradient(65% 50% at 15% 100%, rgba(220,242,190,.9), transparent), linear-gradient(175deg, #b9dccb 0%, #d3ead6 40%, #e8f2df 75%, #f6f8ec 100%)',
    swatch: 'linear-gradient(135deg, #91ccb1 0%, #bce1c4 52%, #d5eda8 100%)',
  },
  {
    key: 'sand',
    name: 'Sand',
    css: 'radial-gradient(60% 50% at 90% 0%, rgba(255,255,255,.75), transparent), linear-gradient(180deg, #e3d5c1 0%, #ece1d1 45%, #f5eee3 80%, #faf6ef 100%)',
    swatch: 'linear-gradient(135deg, #cbb392 0%, #e1cfb5 52%, #f2e7d6 100%)',
  },
  {
    key: 'night',
    name: 'Night',
    dark: true,
    css: 'radial-gradient(70% 45% at 50% 110%, rgba(96,140,240,.75), transparent), linear-gradient(180deg, #04060f 0%, #0a1233 45%, #142a78 78%, #2f5bc4 100%)',
    swatch:
      'radial-gradient(75% 75% at 70% 80%, #6094ff 0%, transparent 72%), linear-gradient(145deg, #0b1644 0%, #17358f 52%, #3b6ee0 100%)',
  },
  {
    key: 'aurora',
    name: 'Aurora',
    dark: true,
    css: 'radial-gradient(60% 45% at 18% 105%, rgba(64,200,170,.55), transparent), radial-gradient(55% 40% at 85% -5%, rgba(124,96,224,.45), transparent), linear-gradient(180deg, #05090d 0%, #0a1920 50%, #0e2b31 100%)',
    swatch:
      'radial-gradient(72% 72% at 22% 82%, #3ce0ba 0%, transparent 70%), radial-gradient(70% 70% at 82% 20%, #8b6cf6 0%, transparent 72%), linear-gradient(145deg, #0b1f2c 0%, #123b45 100%)',
  },
  {
    key: 'ember',
    name: 'Ember',
    dark: true,
    css: 'radial-gradient(70% 45% at 50% 110%, rgba(236,118,70,.6), transparent), linear-gradient(180deg, #0b0807 0%, #1d0f0c 50%, #3a1910 100%)',
    swatch:
      'radial-gradient(75% 75% at 62% 82%, #ff934f 0%, transparent 70%), linear-gradient(145deg, #2a120c 0%, #7d2c15 54%, #e56a38 100%)',
  },
]
// Keep the filter's internal url(#g) inside the data payload, including in SSR style attributes.
const glassNoise = encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180">' +
    '<filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/>' +
    '<feColorMatrix type="saturate" values="0"/></filter>' +
    '<rect width="100%" height="100%" filter="url(#g)" opacity="0.07"/></svg>',
).replaceAll('(', '%28').replaceAll(')', '%29')
export const GLASS_DEFAULT_STAGE: Record<ColorMode, string> = {
  light:
    'radial-gradient(55% 45% at 12% 6%, #dfe5f1, transparent), radial-gradient(50% 45% at 94% 96%, #ebe3ec, transparent), linear-gradient(180deg, #eef0f3 0%, #e4e6eb 100%)',
  dark:
    'url(data:image/svg+xml,' + glassNoise + '), radial-gradient(120% 70% at 50% 0%, #545454 0%, #434343 45%, #383838 100%)',
}
function options<K extends string>(...keys: K[]): PresetOption<K>[] {
  return keys.map((key) => ({ key, name: key[0].toUpperCase() + key.slice(1) }))
}
export const LOOK_PRESETS = options('standard', 'glass', 'studio')
export const SIZE_PRESETS = [
  { key: 'sm', name: 'Small', scale: 0.92 },
  { key: 'md', name: 'Medium', scale: 1 },
  { key: 'lg', name: 'Large', scale: 1.1 },
] as const
export const RADIUS_PRESETS = options('sharp', 'default', 'round')
export const FONT_PRESETS = [
  {
    key: 'inter',
    name: 'Inter',
    family: 'Inter, -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif',
  },
  {
    key: 'serif',
    name: 'Serif',
    family: 'ui-serif, "New York", Georgia, Cambria, "Songti SC", SimSun, serif',
  },
  {
    key: 'mono',
    name: 'Mono',
    family: '"JetBrains Mono", "SFMono-Regular", Consolas, "PingFang SC", "Microsoft YaHei", monospace',
  },
] as const
export const CONTRAST_PRESETS = options('default', 'high')
export const MOTION_PRESETS = options('full', 'reduced')
