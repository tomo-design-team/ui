import { useEffect, useState } from 'react'
import { Link, useParams } from '@tanstack/react-router'
import { BLOCK_CATALOG as items } from '@tomo-design/blocks'
import { Input, InputGroup } from '@tomo-design/ui'
import { Search } from 'lucide-react'
import { Catalog } from '../components/Catalog'
import { Detail } from '../components/Detail'
import { Missing } from '../components/Shell'
import { useLanguage } from '../locale'
import { categoryZh, descriptionEn } from '../metadata-en'

const order = [
  'Agent OSS',
  'AI Agents',
  'AI Chat',
  'Layout',
  'Workspace',
  'Collaboration',
  'States',
  'Governance',
  'LLM Ops',
  'Operations',
  'Appearance',
]
const rank = (name: string) => {
  const idx = order.indexOf(name)
  return idx === -1 ? 999 : idx
}
const categories = [
  '全部',
  ...Array.from(new Set(items.map((i) => i.category))).sort((a, b) => rank(a) - rank(b)),
]

export function BlocksPage() {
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
  // The sticky filters remain accessible even far down the catalog.
  function showFirstResult() {
    if (!slug) window.scrollTo({ top: 0, behavior: 'instant' })
  }
  const trimmed = query.trim().toLowerCase()
  const activeCategory = selectedCategory ?? (item && !trimmed ? item.category : '全部')
  const filtered = items.filter(
    (i) =>
      (activeCategory === '全部' || i.category === activeCategory) &&
      [i.slug, i.name, i.description, descriptionEn(i), i.category, categoryZh(i.category), ...(i.keywords ?? [])]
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
            aria-label={t('搜索区块', 'Search blocks')}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              showFirstResult()
            }}
            placeholder={t('搜索区块…', 'Search blocks…')}
          />
        </InputGroup>
        <nav aria-label={t('区块分类', 'Block categories')}>
          {categories.map((c) => (
            <button
              type="button"
              key={c}
              aria-pressed={activeCategory === c}
              onClick={() => {
                choose(c)
                showFirstResult()
              }}
            >
              <span>{categoryName(c)}</span>
              <small>{c === '全部' ? items.length : items.filter((i) => i.category === c).length}</small>
            </button>
          ))}
        </nav>
        {slug && (
          <nav className="component-list" aria-label={t('区块列表', 'Block list')}>
            <div className="sidebar-section-label">
              {activeCategory === '全部' ? t('全部区块', 'All blocks') : categoryName(activeCategory)}
            </div>
            {filtered.map((i) => (
              <Link
                key={i.slug}
                to={'/blocks/' + i.slug}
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
            <Detail key={item.slug} kind="blocks" item={item} />
          ) : (
            <Missing />
          )
        ) : (
          <>
            <div className="intro component-intro">
              <h1>{t('业务区块', 'Interactive blocks')}</h1>
              <span>{filtered.length}</span>
            </div>
            <Catalog kind="blocks" items={filtered} />
          </>
        )}
      </div>
    </div>
  )
}
