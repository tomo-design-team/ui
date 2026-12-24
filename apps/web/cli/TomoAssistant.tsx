import './styles/tomo.css'
import { TomoProvider, TomoLocaleProvider, type TomoLocale } from './tomo/ui'
import type { AppearanceConfig } from './tomo/tokens'
import AssistantPage from './pages/AssistantPage'

export default function TomoAssistant({ appearance, locale = 'zh-CN' }: {
  appearance?: Partial<AppearanceConfig>
  locale?: TomoLocale
}) {
  return (
    <div className="tomo-scope" lang={locale}>
      <TomoProvider className="tomo-demo" appearance={{ accent: 'blue', backdrop: 'plain', ...appearance }}>
        <TomoLocaleProvider value={locale}>
          <AssistantPage />
        </TomoLocaleProvider>
      </TomoProvider>
    </div>
  )
}
