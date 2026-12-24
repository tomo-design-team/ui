import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react'
import { TomoLocaleProvider, type TomoLocale } from '@tomo-design/ui'

export { useTomoLocale as useLanguage } from '@tomo-design/ui'

const key = 'tomo-ui-language'
const Toggle = createContext<() => void>(() => {})

function savedLanguage(): TomoLocale {
  try {
    return localStorage.getItem(key) === 'en' ? 'en' : 'zh-CN'
  } catch {
    return 'zh-CN'
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState(savedLanguage)
  useLayoutEffect(() => {
    document.documentElement.lang = locale
    try {
      localStorage.setItem(key, locale)
    } catch {
      // In private contexts the preference lasts until the page is closed.
    }
  }, [locale])
  return (
    <TomoLocaleProvider value={locale}>
      <Toggle.Provider value={() => setLocale(current => current === 'en' ? 'zh-CN' : 'en')}>
        {children}
      </Toggle.Provider>
    </TomoLocaleProvider>
  )
}

export function useToggleLanguage() {
  return useContext(Toggle)
}
