import './styles/tomo.css'
import { Toaster, TomoProvider, TomoLocaleProvider, type TomoLocale } from './tomo/ui'
import type { AppearanceConfig } from './tomo/tokens'
import { FriendProvider } from './components/brand'
import FriendsPage from './pages/FriendsPage'

export default function TomoFriends({ appearance, locale = 'zh-CN' }: {
  appearance?: Partial<AppearanceConfig>
  locale?: TomoLocale
}) {
  return (
    <div className="tomo-scope" lang={locale}>
      <TomoProvider className="tomo-demo" appearance={{ accent: 'blue', backdrop: 'plain', ...appearance }}>
        <TomoLocaleProvider value={locale}>
          <FriendProvider><FriendsPage /></FriendProvider>
          <Toaster />
        </TomoLocaleProvider>
      </TomoProvider>
    </div>
  )
}
