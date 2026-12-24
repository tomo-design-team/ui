'use client'
import { createContext, useContext } from 'react'

export type TomoLocale = 'zh-CN' | 'en'
const Locale = createContext<TomoLocale>('zh-CN')
export const TomoLocaleProvider = Locale.Provider

const translations = {
  'zh-CN': (zh: string, _en: string) => zh,
  en: (_zh: string, en: string) => en,
}

export function useTomoLocale() {
  const locale = useContext(Locale)
  return { locale, t: translations[locale] }
}
