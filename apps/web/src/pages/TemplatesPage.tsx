import { useParams } from '@tanstack/react-router'
import { TEMPLATE_CATALOG as items } from '@tomo-design/templates'
import { Catalog } from '../components/Catalog'
import { Detail } from '../components/Detail'
import { Missing } from '../components/Shell'
import { useLanguage } from '../locale'

export function TemplatesPage() {
  const { t } = useLanguage()
  const { slug } = useParams({ strict: false })
  const item = items.find((i) => i.slug === slug)
  return (
    <div className="wrap page">
      {slug ? (
        item ? (
          <Detail key={item.slug} kind="templates" item={item} />
        ) : (
          <Missing />
        )
      ) : (
        <>
          <div className="intro component-intro">
            <h1>{t('页面模板', 'Page templates')}</h1>
            <span>{items.length}</span>
          </div>
          <Catalog kind="templates" items={items} />
        </>
      )}
    </div>
  )
}
