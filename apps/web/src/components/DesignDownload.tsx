import { Button } from '@tomo-design/ui'
import { Download } from 'lucide-react'
import { useLanguage } from '../locale'

interface DesignDownloadProps {
  onSave: () => void
  action?: 'export' | 'download'
  size?: 'sm' | 'md'
}

export function DesignDownload({ onSave, action = 'download', size = 'sm' }: DesignDownloadProps) {
  const { t } = useLanguage()
  return (
    <Button size={size} onClick={onSave}>
      <Download size={size === 'sm' ? 14 : 16} aria-hidden />
      {action === 'export' ? t('导出 .tomo', 'Export .tomo') : t('下载 .tomo', 'Download .tomo')}
    </Button>
  )
}
