import { useLanguage } from '../locale'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Dialog, Kbd } from '@tomo-design/ui'
import { Search, CornerDownLeft } from 'lucide-react'
import { art } from './brand'
import { searchIndex } from '../catalog'

export function SearchDialog() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const input = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState(''),
    [active, setActive] = useState(0)
  const terms = query.trim().toLowerCase().split(/\s+/)
  const results = open ? searchIndex.filter(i => terms.every(q => i.terms.includes(q))) : []
  useEffect(() => {
    function toggle(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', toggle)
    return () => window.removeEventListener('keydown', toggle)
  }, [])
  useEffect(() => {
    if (!open) {
      setQuery('')
      setActive(0)
    }
  }, [open])
  useEffect(() => {
    document.getElementById('result-' + active)?.scrollIntoView({ block: 'nearest' })
  }, [active, query])
  function go(index: number) {
    if (results[index]) {
      setOpen(false)
      void navigate({ to: results[index].path })
    }
  }
  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <button className="tool-pill search-trigger" aria-label={t('全局搜索', 'Global search')}>
          <Search size={16} />
          <span>{t('搜索组件', 'Search')}</span>
          <Kbd>⌘ K</Kbd>
        </button>
      }
      title={t('搜索 Tomo UI', 'Search Tomo UI')}
      className="search-dialog"
    >
      <div className="row search-field">
        <Search size={18} />
        <input
          ref={input}
          autoFocus
          role="combobox"
          aria-label={t('搜索组件、区块、模板或文档', 'Search components, blocks, templates or docs')}
          aria-expanded
          aria-controls="results"
          aria-activedescendant={results[active] ? 'result-' + active : undefined}
          placeholder={t('搜索组件、区块、模板或文档…', 'Search components, blocks, templates or docs…')}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || !results.length) return
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((active + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length)
            }
            if (e.key === 'Enter') {
              e.preventDefault()
              go(active)
            }
          }}
        />
      </div>
      <div id="results" role="listbox" aria-label={t('搜索结果', 'Search results')}>
        {results.map((r, i) => (
          <button
            id={'result-' + i}
            key={r.path}
            role="option"
            tabIndex={-1}
            aria-selected={i === active}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => go(i)}
          >
            <span>{t(r.name, r.nameEn)}</span>
            <small>{t(r.section, r.sectionEn)}</small>
            {i === active && <CornerDownLeft size={14} />}
          </button>
        ))}
      </div>
      {open && !results.length && (
        <div className="search-empty">
          <img src={art.search} width={108} alt="" />
          <p role="status">{t('没有匹配项，请换个关键词。', 'No matches. Try another keyword.')}</p>
          <button type="button" className="text-link" onClick={() => {
            setQuery('')
            input.current?.focus()
          }}>{t('清空关键词', 'Clear search')}</button>
        </div>
      )}
      <small className="muted">{t('↑ ↓ 选择　 ↵ 打开　 Esc 关闭', '↑ ↓ Select　 ↵ Open　 Esc Close')}</small>
    </Dialog>
  )
}
