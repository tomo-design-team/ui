'use client'
import { useState } from 'react'
import { useTomoAppearance, Button, cn, SegmentedControl, Switch, TomoProvider } from '@tomo-design/ui'
import {
  ACCENT_PRESETS,
  BACKDROP_PRESETS,
  LOOK_PRESETS,
  FONT_PRESETS,
  RADIUS_PRESETS,
  SIZE_PRESETS,
  CONTRAST_PRESETS,
  MOTION_PRESETS,
  generateThemeCss,
  type PresetOption,
  type AppearanceConfig,
} from '@tomo-design/tokens'
import { Check, RotateCcw, Code2 } from 'lucide-react'
import { Panel, interactive, CopyAction } from './shared.js'
import type { AppearancePanelProps } from './index.js'
// The provider currently exposes only a required hook. Re-throw unrelated errors.
function useOptionalAppearance() {
  try {
    return useTomoAppearance()
  } catch (error) {
    if (error instanceof Error && error.message === 'useTomoAppearance requires TomoProvider') return null
    throw error
  }
}
export function AppearancePanel(props: AppearancePanelProps) {
  const theme = useOptionalAppearance()
  return theme ? (
    <Controls {...props} theme={theme} />
  ) : (
    <TomoProvider>
      <AppearancePanel {...props} />
    </TomoProvider>
  )
}
function Controls({
  theme,
  compact,
  showCssExport = true,
  onExportCss,
  className,
}: AppearancePanelProps & { theme: ReturnType<typeof useTomoAppearance> }) {
  const { appearance: a, setAppearance: set, resetAppearance } = theme
  const [exporting, show] = useState(false)
  const css = generateThemeCss(a)
  function axis(
    key: Exclude<keyof AppearanceConfig, 'opaque' | 'transparency'>,
    label: string,
    items: readonly PresetOption[],
  ) {
    return (
      <div data-name={label} className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="font-medium">{label}</span>
        <SegmentedControl
          className="min-w-0 text-[.88em] [&_[role=radio]]:px-2"
          label={label}
          value={a[key]}
          onValueChange={(v) => set({ [key]: v })}
          options={items.map((p) => ({ value: p.key, label: p.name }))}
        />
      </div>
    )
  }
  return (
    <Panel
      className={cn('w-full', compact && 'gap-2.5 p-3', className)}
      title="外观"
      extra={
        <Button
          data-name="重置外观"
          variant="ghost"
          size="sm"
          onClick={() => {
            resetAppearance()
            show(false)
          }}
        >
          <RotateCcw size={14} />
          重置
        </Button>
      }
    >
      {axis('look', '风格', LOOK_PRESETS)}
      {axis('mode', '模式', [
        { key: 'light', name: 'Light' },
        { key: 'dark', name: 'Dark' },
      ])}
      <div className="flex flex-wrap items-center justify-between gap-2" data-name="强调色">
        <b className="font-medium">强调色</b>
        <div className="flex gap-2">
          {ACCENT_PRESETS.map((p) => (
            <button
              type="button"
              data-name={p.name}
              aria-label={p.name}
              title={p.name}
              key={p.key}
              aria-pressed={p.key === a.accent}
              className={cn(
                interactive,
                'grid size-6 place-items-center rounded-full text-on-feature aria-pressed:ring-2 aria-pressed:ring-fg aria-pressed:ring-offset-2 aria-pressed:ring-offset-solid',
              )}
              style={{ background: p.swatch }}
              onClick={() => set({ accent: p.key })}
            >
              {p.key === a.accent && <Check size={14} strokeWidth={3} />}
            </button>
          ))}
        </div>
      </div>
      <div data-name="背景" className="grid gap-2">
        <span className="font-medium">背景 · {BACKDROP_PRESETS.find((p) => p.key === a.backdrop)?.name}</span>
        <div className="grid grid-cols-5 gap-2">
          {BACKDROP_PRESETS.map((p) => (
            <button
              type="button"
              data-name={p.name}
              aria-label={p.name}
              key={p.key}
              title={p.name}
              aria-pressed={p.key === a.backdrop}
              className={cn(
                interactive,
                'flex aspect-[1.48] max-h-16 items-end justify-end p-1 shadow-[var(--shadow-control)] aria-pressed:ring-2 aria-pressed:ring-select',
              )}
              style={{ background: p.css || 'var(--canvas)' }}
              onClick={() => set({ backdrop: p.key })}
            >
              {p.key === a.backdrop && (
                <Check className="rounded-full bg-select p-0.5 text-on-feature" size={16} />
              )}
            </button>
          ))}
        </div>
      </div>
      {axis('size', '尺寸', SIZE_PRESETS)}
      {axis('radius', '圆角', RADIUS_PRESETS)}
      {axis('font', '字体', FONT_PRESETS)}
      {axis('contrast', '对比度', CONTRAST_PRESETS)}
      {axis('motion', '动效', MOTION_PRESETS)}
      <label className="flex items-center justify-between gap-2 py-1 font-medium">
        减弱透明度
        <Switch aria-label="减弱透明度" checked={a.opaque} onCheckedChange={(opaque) => set({ opaque })} />
      </label>
      {showCssExport && (
        <>
          <Button
            data-name="导出主题"
            variant="secondary"
            onClick={() => {
              show(!exporting)
              if (!exporting) onExportCss?.(css)
            }}
            aria-expanded={exporting}
          >
            <Code2 size={16} />
            {exporting ? '收起 CSS' : '导出最小 CSS'}
          </Button>
          {exporting && (
            <>
              <pre className="max-h-48 overflow-auto rounded-panel bg-subtle p-3 text-[.86em]">{css}</pre>
              <CopyAction value={css} label="复制 CSS" />
            </>
          )}
        </>
      )}
    </Panel>
  )
}
