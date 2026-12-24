import { useSyncExternalStore } from 'react'
import {
  ACCENT_PRESETS,
  BACKDROP_PRESETS,
  GLASS_DEFAULT_STAGE,
  MAX_GLASS_TRANSPARENCY,
  LOOK_PRESETS,
  SIZE_PRESETS,
  RADIUS_PRESETS,
  FONT_PRESETS,
  CONTRAST_PRESETS,
  MOTION_PRESETS,
  generateThemeCss,
  glassTransparency,
  recommendedGlassTransparency,
  type AppearanceConfig,
} from '@tomo-design/tokens'
import {
  CopyButton,
  IconButton,
  Popover,
  SegmentedControl,
  Slider,
  Switch,
  Tabs,
  useTomoAppearance,
} from '@tomo-design/ui'
import { Check, Palette, RotateCcw } from 'lucide-react'
import { useLanguage } from '../locale'
import { friends, TomoAvatar, useFriend } from './brand'

export const labels: Record<keyof AppearanceConfig, [string, string]> = {
  look: ['风格', 'Look'], mode: ['模式', 'Mode'], accent: ['强调色', 'Accent'],
  backdrop: ['背景', 'Backdrop'], size: ['尺寸', 'Size'], radius: ['圆角', 'Radius'],
  font: ['字体', 'Font'], contrast: ['对比度', 'Contrast'], motion: ['动效', 'Motion'],
  opaque: ['不透明', 'Opaque'],
  transparency: ['透明度', 'Transparency'],
}
export const presetZh: Record<string, string> = {
  Light: '浅色', Dark: '深色', Small: '小', Medium: '中', Large: '大',
  Sharp: '直角', Default: '默认', Round: '圆润', Serif: '衬线', Mono: '等宽',
  High: '高', Full: '完整', Reduced: '减少',
  Blue: '蓝色', Violet: '紫色', Teal: '青绿', Orange: '橙色', Rose: '玫红', Graphite: '石墨',
  Plain: '纯色', Dawn: '破晓', Lagoon: '泻湖', Dusk: '暮色', Mist: '薄雾', Meadow: '草甸',
  Sand: '沙丘', Night: '夜色', Aurora: '极光', Ember: '余烬',
}

const axes = {
  look: LOOK_PRESETS,
  mode: [
    { key: 'light', name: 'Light' },
    { key: 'dark', name: 'Dark' },
  ],
  size: SIZE_PRESETS,
  radius: RADIUS_PRESETS,
  font: FONT_PRESETS,
  contrast: CONTRAST_PRESETS,
  motion: MOTION_PRESETS,
}
function Axis({ axis }: { axis: keyof typeof axes }) {
  const { t } = useLanguage()
  const { appearance, setAppearance } = useTomoAppearance()
  return (
    <SegmentedControl
      label={t(...labels[axis])}
      value={appearance[axis]}
      options={axes[axis].map(({ key, name }) => ({ value: key, label: t(presetZh[name] ?? name, name) }))}
      onValueChange={(value) => setAppearance({ [axis]: value })}
    />
  )
}

function Swatches({ axis }: { axis: 'backdrop' | 'accent' }) {
  const { t } = useLanguage()
  const { appearance, setAppearance } = useTomoAppearance()
  const dark = appearance.mode === 'dark'
  const isGlass = appearance.look === 'glass'

  const renderSwatch = (item: (typeof ACCENT_PRESETS)[number] | (typeof BACKDROP_PRESETS)[number]) => {
    const selected = appearance[axis] === item.key
    const isBackdrop = axis === 'backdrop'
    const isLightSwatch = isBackdrop && (item.key === 'plain' ? !dark : !('dark' in item && item.dark))
    const background = isBackdrop
      ? item.key === 'plain'
        ? isGlass
          ? GLASS_DEFAULT_STAGE[appearance.mode]
          : dark
            ? '#232326'
            : '#ececef'
        : ('swatch' in item && item.swatch) || ('css' in item ? item.css : 'var(--solid)')
      : 'swatch' in item && item.swatch
        ? item.swatch
        : 'var(--solid)'
    const name = t(presetZh[item.name], item.name)
    const title = isBackdrop && !isGlass && item.key !== 'plain' ? name + ' · Glass' : name
    const handleClick = () => {
      if (isBackdrop && item.key !== 'plain' && !isGlass) {
        setAppearance({ look: 'glass', backdrop: item.key as AppearanceConfig['backdrop'] })
        return
      }
      setAppearance({ [axis]: item.key })
    }
    return (
      <button
        type="button"
        key={item.key}
        aria-label={name}
        title={title}
        aria-pressed={selected}
        data-tone={isLightSwatch ? 'light' : 'dark'}
        style={{ background }}
        onClick={handleClick}
      >
        {selected && <Check size={12} />}
      </button>
    )
  }

  if (axis === 'backdrop') {
    const lightGroup = BACKDROP_PRESETS.filter((b) => !b.dark)
    const darkGroup = BACKDROP_PRESETS.filter((b) => b.dark)
    return (
      <div
        className="swatches backdrop-groups"
        role="group"
        aria-label={t(...labels[axis])}
        data-inactive={!isGlass ? 'true' : undefined}
      >
        <div className="backdrop-group">
          <span className="backdrop-group-label">{t('浅色 / 默认', 'Light / Default')}</span>
          <div className="swatch-row">{lightGroup.map(renderSwatch)}</div>
        </div>
        <div className="backdrop-group">
          <span className="backdrop-group-label">{t('深色', 'Dark')}</span>
          <div className="swatch-row">{darkGroup.map(renderSwatch)}</div>
        </div>
      </div>
    )
  }

  return (
    <div className="swatches" role="group" aria-label={t(...labels[axis])}>
      {ACCENT_PRESETS.map(renderSwatch)}
    </div>
  )
}

const reducedTransparency = typeof window === 'undefined'
  ? undefined
  : window.matchMedia?.('(prefers-reduced-transparency: reduce)')
function subscribeTransparency(notify: () => void) {
  reducedTransparency?.addEventListener('change', notify)
  return () => reducedTransparency?.removeEventListener('change', notify)
}

function TransparencyControl() {
  const { t } = useLanguage()
  const { appearance, setAppearance } = useTomoAppearance()
  const reduced = useSyncExternalStore(subscribeTransparency, () => !!reducedTransparency?.matches, () => false)
  const value = reduced ? 0 : glassTransparency(appearance)
  const recommended = recommendedGlassTransparency(appearance.mode, appearance.contrast)
  const reason = appearance.look !== 'glass' ? t('仅 Glass', 'Glass only')
    : reduced ? t('系统已限制', 'System setting')
    : appearance.opaque ? t('已关闭', 'Off') : ''
  const restore = t(`使用建议值 ${recommended}%`, `Use recommended ${recommended}%`)

  return (
    <div className="setting transparency" data-axis="transparency">
      <div className="between">
        <span className="setting-label">{t(...labels.transparency)}</span>
        <output>{value}%</output>
        {reason && <small>{reason}</small>}
        <button type="button" disabled={!!reason} aria-label={restore} title={restore}
          onClick={() => setAppearance({ transparency: null })}>
          {!reason && <RotateCcw size={12} />}
          {t('建议', 'Suggested')} {recommended}%
        </button>
      </div>
      <Slider
        label={t(...labels.transparency)}
        min={0}
        max={MAX_GLASS_TRANSPARENCY}
        value={value}
        disabled={!!reason}
        getAriaValueText={(_, percent) => percent + '%'}
        onValueChange={(transparency) => setAppearance({ transparency })}
      />
    </div>
  )
}

function Setting({ axis }: { axis: keyof AppearanceConfig }) {
  const { t } = useLanguage()
  const { appearance, setAppearance } = useTomoAppearance()
  if (axis === 'transparency') return <TransparencyControl />
  return (
    <div className={axis === 'backdrop' ? 'between setting setting-backdrop' : 'between setting'} data-axis={axis}>
      <span className="setting-label">
        <span>{t(...labels[axis])}</span>
        {axis === 'backdrop' && appearance.look !== 'glass' && (
          <em className="setting-tag">{t('仅 Glass', 'Glass only')}</em>
        )}
      </span>
      {axis === 'opaque' ? (
        <Switch
          aria-label={t(...labels[axis])}
          checked={appearance.opaque}
          onCheckedChange={(opaque) => setAppearance({ opaque })}
        />
      ) : axis === 'accent' || axis === 'backdrop' ? (
        <Swatches axis={axis} />
      ) : (
        <Axis axis={axis} />
      )}
    </div>
  )
}

function SiteAppearanceControl() {
  const { t } = useLanguage()
  const { appearance, resetAppearance } = useTomoAppearance()
  const { preview } = useFriend()
  const friend = friends[preview]
  const title = t('外观', 'Appearance')
  const reset = t('重置', 'Reset')
  const copy = t('复制主题 CSS', 'Copy theme CSS')
  const settings = (...keys: (keyof AppearanceConfig)[]) => keys.map(axis => <Setting key={axis} axis={axis} />)
  return (
    <div className="appearance-controls">
      <h3 className="palette-title">
        <TomoAvatar key={friend.id} friend={friend.id} size={28} alt="" title={t(friend.name, friend.nameEn)} />
        <span className="sr-only">{title}</span>
      </h3>
      <Tabs
        className="palette-tabs"
        label={title}
        items={[
          { value: 'theme', label: t('主题', 'Theme'), content: settings('look', 'mode', 'accent', 'contrast') },
          { value: 'glass', label: t('玻璃', 'Glass'), content: settings('backdrop', 'opaque', 'transparency') },
          { value: 'details', label: t('细节', 'Details'), content: settings('size', 'radius', 'font', 'motion') },
        ]}
      />
      <div className="palette-actions">
        <IconButton label={reset} title={reset} size="sm" onClick={resetAppearance}>
          <RotateCcw size={14} />
        </IconButton>
        <CopyButton text={generateThemeCss(appearance)} aria-label={copy} title={copy} size="sm" />
      </div>
    </div>
  )
}
export function AppearancePopover() {
  const { t } = useLanguage()
  const { appearance } = useTomoAppearance()
  return (
    <Popover
      side="top"
      positionMethod="fixed"
      className="appearance-popover"
      trigger={
        <button
          type="button"
          aria-label={t('外观', 'Appearance')}
          title={t('外观', 'Appearance') + ' · ' + appearance.look}
          className="appearance-fab"
        >
          <Palette size={18} />
        </button>
      }
    >
      <SiteAppearanceControl />
    </Popover>
  )
}
