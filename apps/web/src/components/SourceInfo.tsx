import type { SourceVersion } from '../../../../scripts/source-info.mjs'
import type { Entry } from '../catalog'
import { useLanguage } from '../locale'
import './SourceInfo.css'

declare const __TOMO_SOURCE_INFO__: Record<string, SourceVersion>

const dateFormat = { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' } as const
const formats = {
  'zh-CN': formatters('zh-CN'),
  en: formatters('en'),
}

function formatters(locale: string) {
  return {
    date: new Intl.DateTimeFormat(locale, dateFormat),
    dateTime: new Intl.DateTimeFormat(locale, {
      ...dateFormat,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }),
  }
}

export function SourceInfo({ item, detail = false }: { item: Entry; detail?: boolean }) {
  const { t, locale } = useLanguage()
  const { date, dateTime } = formats[locale]
  const path = 'sourceHint' in item ? item.sourceHint : item.sourceFile
  const info = __TOMO_SOURCE_INFO__[path + '#' + item.name]
  if (!info) return null
  return (
    <div className="source-info" data-detail={detail}>
      <span title={t('所属包版本', 'Package version')}>
        {detail && t('包版本 ', 'Package ')}
        <code>v{info.version}</code>
      </span>
      {info.updatedAt && (
        <time dateTime={info.updatedAt} title={t('源码最近提交时间（北京时间）', 'Last source commit (UTC+8)')}>
          {detail ? t('源码更新 ', 'Source updated ') : t('更新于 ', 'Updated ')}
          {(detail ? dateTime : date).format(new Date(info.updatedAt))}
        </time>
      )}
      {detail && info.revision && (
        <span title={path}>
          {t('修订', 'Revision')} <code>{info.revision}</code>
        </span>
      )}
    </div>
  )
}
