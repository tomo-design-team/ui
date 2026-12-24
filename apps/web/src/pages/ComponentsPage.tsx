import { useEffect, useState } from 'react'
import { Link, useParams } from '@tanstack/react-router'
import { Input, InputGroup, UI_COMPONENT_CATALOG as items } from '@tomo-design/ui'
import { Search } from 'lucide-react'
import { Catalog } from '../components/Catalog'
import { Detail } from '../components/Detail'
import { Missing } from '../components/Shell'
import { useLanguage } from '../locale'
import { categoryZh, descriptionEn } from '../metadata-en'

const categories = ['全部', ...new Set(items.map((i) => i.category))]
export function ComponentsPage() {
  const { t } = useLanguage()
  const categoryName = (key: string) => key === '全部' ? t('全部', 'All') : t(categoryZh(key), key)
  const { slug } = useParams({ strict: false }),
    [query, setQuery] = useState(''),
    [selectedCategory, choose] = useState<string | null>(null)
  const item = items.find((i) => i.slug === slug)
  useEffect(() => {
    if (item && selectedCategory && selectedCategory !== '全部' && item.category !== selectedCategory) {
      choose(null)
    }
  }, [slug])
  const trimmed = query.trim().toLowerCase()
  const activeCategory = selectedCategory ?? (item && !trimmed ? item.category : '全部')
  const filtered = items.filter(
    (i) =>
      (activeCategory === '全部' || i.category === activeCategory) &&
      [i.slug, i.name, i.description, descriptionEn(i), i.category, categoryZh(i.category)]
        .join(' ')
        .toLowerCase()
        .includes(trimmed),
  )
  return (
    <div className="wrap page split">
      <aside className="sidebar">
        <InputGroup className="sidebar-search">
          <Search size={14} />
          <Input
            type="search"
            aria-label={t('搜索组件', 'Search components')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('搜索组件…', 'Search components…')}
          />
        </InputGroup>
        <nav aria-label={t('组件分类', 'Component categories')}>
          {categories.map((c) => (
            <button
              type="button"
              key={c}
              aria-pressed={activeCategory === c}
              onClick={() => choose(c)}
            >
              <span>{categoryName(c)}</span>
              <small>{c === '全部' ? items.length : items.filter((i) => i.category === c).length}</small>
            </button>
          ))}
        </nav>
        {slug && (
          <nav className="component-list" aria-label={t('组件列表', 'Component list')}>
            <div className="sidebar-section-label">
              {activeCategory === '全部' ? t('全部组件', 'All components') : categoryName(activeCategory)}
            </div>
            {filtered.map((i) => (
              <Link
                key={i.slug}
                to={'/components/' + i.slug}
                aria-current={i.slug === slug ? 'page' : undefined}
              >
                {i.name}
              </Link>
            ))}
            {!filtered.length && <p className="muted sidebar-empty">{t('没有匹配项', 'No matches')}</p>}
          </nav>
        )}
      </aside>
      <div className="split-main">
        {slug ? (
          item ? (
            <Detail key={item.slug} kind="components" item={item} />
          ) : (
            <Missing />
          )
        ) : (
          <>
            <div className="intro component-intro">
              <h1>{t('基础组件', 'UI components')}</h1>
              <span>{filtered.length}</span>
            </div>
            <Catalog kind="components" items={filtered} />
          </>
        )}
      </div>
    </div>
  )
}
