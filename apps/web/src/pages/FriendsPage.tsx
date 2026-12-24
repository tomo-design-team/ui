import { useRef, useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  Circle,
  CornerDownLeft,
  FileUp,
  Folder,
  Frame,
  LayoutTemplate,
  RotateCcw,
  Search,
  Smartphone,
  Square,
  X,
} from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  IconButton,
  Input,
  InputGroup,
  SegmentedControl,
  Surface,
  useToast,
  useTomoAppearance,
  useTomoLocale,
} from '@tomo-design/ui'
import { friends, TomoIllustration, useFriend } from '../components/brand'
import '../styles/friends.css'

export default function FriendsPage() {
  const { t } = useTomoLocale()
  const scenes = [
    { value: 'avatars', label: t('角色头像', 'Avatars') },
    { value: 'empty', label: t('空工作区', 'Workspace') },
    { value: 'search', label: t('项目搜索', 'Search') },
  ]
  const { appearance } = useTomoAppearance()
  const applied = useFriend()
  const [scene, setScene] = useState('avatars')
  const current = friends[applied.index]
  const currentName = t(current.name, current.nameEn)
  const plainGlass =
    appearance.look === 'glass' && appearance.backdrop === 'plain' && appearance.mode === 'light'
  return (
    <div className="friends-page" data-sky={plainGlass || undefined}>
      <div className="friends-nav">
        <h1>Tomo Friends</h1>
        <SegmentedControl label={t('体验场景', 'Demo scenes')} options={scenes} value={scene} onValueChange={setScene} />
        <IconButton
          label={t('更换我的头像 · ', 'Change my avatar · ') + currentName}
          title={currentName}
          onClick={() => setScene('avatars')}
        >
          <Avatar className="friends-current" data-shape={applied.shape} src={current.src} alt={currentName} />
        </IconButton>
      </div>
      <section hidden={scene !== 'avatars'} className="friends-scene" aria-label={scenes[0].label}>
        <AvatarChooser {...applied} />
      </section>
      <section hidden={scene !== 'empty'} className="friends-scene" aria-label={scenes[1].label}>
        <ProjectPreview back={t('返回', 'Back')}>{(open) => <EmptyWorkspace open={open} />}</ProjectPreview>
      </section>
      <section hidden={scene !== 'search'} className="friends-scene" aria-label={t('项目搜索', 'Project search')}>
        <ProjectPreview back={t('返回搜索', 'Back to search')}>{(open) => <ProjectSearch open={open} />}</ProjectPreview>
      </section>
    </div>
  )
}

function AvatarChooser({ index, shape, preview: selected, select, apply }: ReturnType<typeof useFriend>) {
  const [mask, setMask] = useState(shape)
  const { toast } = useToast()
  const { t } = useTomoLocale()
  const friend = friends[selected]
  const friendName = t(friend.name, friend.nameEn)
  return (
    <Surface className="friends-chooser">
      <div className="friends-preview" data-shape={mask}>
        <div className="friends-portrait">
          <svg viewBox="0 0 420 380" fill="none" aria-hidden>
            <g stroke="currentColor">
              <circle cx="210" cy="190" r="150" strokeDasharray="4 6" opacity=".44" />
              <ellipse cx="210" cy="190" rx="204" ry="64" transform="rotate(-25 210 190)" opacity=".55" />
              <circle cx="362" cy="96" r="6" fill="var(--solid)" strokeWidth="2" />
              <circle cx="106" cy="300" r="4.5" fill="currentColor" />
              <path d="M66 123v18m-9-9h18m284 132v16m-8-8h16" strokeWidth="2" strokeLinecap="round" />
            </g>
            <path d="M111 45q3 18 20 20-17 2-20 19-3-17-20-19 17-3 20-20" fill="#ff972c" />
          </svg>
          <Avatar className="friends-feature" src={friend.src} alt={friendName} />
        </div>
        <div aria-live="polite">
          <span className="friends-number">TOMO FRIENDS / {String(selected + 1).padStart(2, '0')}</span>
          <h2>{friendName}</h2>
          <p>{t(friend.line, friend.lineEn)}</p>
        </div>
        <div className="friends-scales" aria-label={t('头像尺寸预览', 'Avatar sizes')}>
          {[48, 32, 24].map((size) => (
            <span key={size}>
              <Avatar src={friend.src} style={{ width: size, height: size }} />
              {size}
              <span className="sr-only"> {t('像素', 'pixels')}</span>
            </span>
          ))}
        </div>
      </div>
      <div className="friends-choices">
        <div className="between">
          <h2>{t('更换头像', 'Change avatar')}</h2>
          <div className="friends-masks" role="group" aria-label={t('预览形状', 'Avatar shape')}>
            <IconButton
              label={t('圆形预览', 'Circle preview')}
              title={t('圆形预览', 'Circle preview')}
              aria-pressed={mask === 'circle'}
              onClick={() => setMask('circle')}
            >
              <Circle size={16} />
            </IconButton>
            <IconButton
              label={t('圆角预览', 'Rounded square preview')}
              title={t('圆角预览', 'Rounded square preview')}
              aria-pressed={mask === 'square'}
              onClick={() => setMask('square')}
            >
              <Square size={16} />
            </IconButton>
          </div>
        </div>
        <div className="friends-grid" role="group" aria-label={t('选择 Tomo 角色', 'Choose a Tomo character')}>
          {friends.map(({ id, name, nameEn, src }, i) => (
            <button type="button" key={id} aria-pressed={selected === i} onClick={() => select(i)}>
              <span className="friends-thumb">
                <Avatar src={src} fallback={t(name, nameEn)[0]} />
                {selected === i && <Check size={16} strokeWidth={3} aria-hidden />}
              </span>
              {t(name, nameEn)}
            </button>
          ))}
        </div>
        <div className="friends-actions">
          <Button
            variant="ghost"
            onClick={() => {
              select(index)
              setMask(shape)
              toast({ title: t('已还原为当前头像', 'Current avatar restored') })
            }}
          >
            {t('还原', 'Restore')}
          </Button>
          <Button
            onClick={() => {
              apply(selected, mask)
              toast({ title: t('已使用「' + friendName + '」头像', 'Avatar changed to ' + friendName) })
            }}
          >
            <Check size={17} />
            {t('使用这个头像', 'Use this avatar')}
          </Button>
        </div>
      </div>
    </Surface>
  )
}

// Keep both labels with the sample so an open preview can switch languages in place.
type Label = readonly [zh: string, en: string]
type SampleProject = { name: Label; screens: Label[]; info?: Label; kind?: 'mobile' }
type Project = SampleProject | { name: string; size: number; kind: 'file' }

type Open = (project: Project, trigger: HTMLButtonElement) => void

// Keep the originating controls mounted so the preview can return to the exact search and focus.
function ProjectPreview({ back, children }: { back: string; children: (open: Open) => ReactNode }) {
  const { t } = useTomoLocale()
  const [project, setProject] = useState<Project>()
  const trigger = useRef<HTMLButtonElement | null>(null)
  function close() {
    setProject(undefined)
    requestAnimationFrame(() => trigger.current?.focus())
  }
  return (
    <>
      <div hidden={!!project} className="friends-content">
        {children((next, button) => {
          trigger.current = button
          setProject(next)
        })}
      </div>
      {project && (
        <Surface
          className="friends-project"
          onKeyDown={(event) => {
            if (event.key === 'Escape') close()
          }}
        >
          <div className="between">
            <Button autoFocus variant="ghost" onClick={close}>
              <ArrowLeft size={16} />
              {back}
            </Button>
            <Badge variant="accent">{t('本地预览', 'Local preview')}</Badge>
          </div>
          <h2>{project.kind === 'file' ? project.name : t(...project.name)}</h2>
          <div className="friends-boards" data-kind={project.kind}>
            {project.kind === 'file' ? (
              <FileUp size={48} />
            ) : !project.screens.length ? (
              <div aria-label={t('空白画板', 'Blank frame')} />
            ) : (
              project.screens.map((label) => (
                <div key={label[0]}>
                  <strong>{t(...label)}</strong>
                  <i />
                  <span />
                  <span />
                </div>
              ))
            )}
          </div>
          {project.kind === 'file' ? (
            <p>
              {Math.ceil(project.size / 1024)} KB · {t(
                '仅显示本地文件信息，未读取或保存项目内容。',
                'Only file details are shown. Project contents stay on your device and are never read.',
              )}
            </p>
          ) : project.info && <p>{t(...project.info)}</p>}
        </Surface>
      )}
    </>
  )
}

const templates: (SampleProject & { hint: Label; icon: typeof Frame })[] = [
  {
    name: ['空白画布', 'Blank canvas'],
    hint: ['自由排布画板', 'Arrange frames freely'],
    icon: Frame,
    screens: [],
    info: ['空白画板 · 1440 × 960', 'Blank frame · 1440 × 960'],
  },
  {
    name: ['网站首页', 'Homepage'],
    hint: ['导航、主视觉与页脚', 'Navigation, hero and footer'],
    icon: LayoutTemplate,
    screens: [['网站首页', 'Homepage']],
    info: ['导航、主视觉与页脚 · 1440 × 960', 'Navigation, hero and footer · 1440 × 960'],
  },
  {
    name: ['移动端原型', 'Mobile prototype'],
    hint: ['从三屏流程开始', 'Start with three screens'],
    icon: Smartphone,
    kind: 'mobile',
    screens: [['发现', 'Explore'], ['路线详情', 'Route details'], ['我的收藏', 'Favorites']],
    info: ['3 张画板 · 390 × 844', '3 frames · 390 × 844'],
  },
]

function EmptyWorkspace({ open }: { open: Open }) {
  const { t } = useTomoLocale()
  const input = useRef<HTMLInputElement>(null)
  const choose = useRef<HTMLButtonElement>(null)
  const [error, setError] = useState<'format' | 'empty'>()
  return (
    <div className="friends-empty">
      <TomoIllustration className="friends-art" loading="lazy" scene="empty"
        alt={t('Tomo 从透明蓝色项目文件夹探出头', 'Tomo peeks out of a blue project folder')} />
      <h2>{t('开始第一个项目', 'Start your first project')}</h2>
      <p>{t('从空白画布开始，或选一个模板试试。', 'Start with a blank canvas or try a template.')}</p>
      <div className="friends-starters">
        {templates.map(({ icon: Icon, hint, ...project }) => (
          <button
            type="button"
            className="tomo-surface-regular"
            key={project.name[0]}
            onClick={(event) => {
              setError(undefined)
              open(project, event.currentTarget)
            }}
          >
            <span>
              <Icon size={24} />
            </span>
            <ArrowUpRight size={17} />
            <strong>{t(...project.name)}</strong>
            <small>{t(...hint)}</small>
          </button>
        ))}
      </div>
      <div className="friends-quick">
        <Button
          variant="secondary"
          ref={choose}
          title={t('仅显示本地文件名和大小，不读取或上传内容', 'Show only the file name and size without reading or uploading its contents')}
          onClick={() => input.current?.click()}
        >
          <FileUp size={16} />
          {t('选择本地文件', 'Choose local file')}
        </Button>
        <input
          ref={input}
          hidden
          type="file"
          accept=".tomo"
          aria-label={t('选择 .tomo 文件', 'Choose a .tomo file')}
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (!file || !choose.current) return
            if (!/\.tomo$/i.test(file.name) || !file.size) {
              setError(file.size ? 'format' : 'empty')
              return
            }
            setError(undefined)
            open({ name: file.name, size: file.size, kind: 'file' }, choose.current)
          }}
        />
        <Button
          variant="ghost"
          onClick={(event) => {
            setError(undefined)
            open(
              {
                name: ['城市漫游', 'City Walk'],
                screens: [['城市漫游', 'City Walk'], ['沿江散步指南', 'Riverside walk'], ['江滨书店', 'Riverside Books']],
                info: ['示例项目 · 3 张画板', 'Sample project · 3 frames'],
              },
              event.currentTarget,
            )
          }}
        >
          <BookOpen size={16} />
          {t('查看示例项目', 'View sample project')}
        </Button>
      </div>
      {error && (
        <p role="alert">
          {error === 'format'
            ? t('请选择 .tomo 格式的文件。', 'Choose a .tomo file.')
            : t('文件为空，请重新选择。', 'This file is empty. Choose another file.')}
        </p>
      )}
    </div>
  )
}

type RecordItem = SampleProject & {
  type: 'project' | 'frame'
  days: number
  mine: boolean
  icon: typeof Frame
}
const records: RecordItem[] = [
  {
    name: ['城市漫游 · 评审稿', 'City Walk · Review'],
    days: 2,
    mine: true,
    type: 'project',
    icon: Folder,
    screens: [['路线概览', 'Route overview'], ['沿江散步指南', 'Riverside walk'], ['江滨书店', 'Riverside Books']],
  },
  {
    name: ['城市漫游 · 路线详情', 'City Walk · Route details'],
    days: 4,
    mine: true,
    type: 'frame',
    icon: Frame,
    screens: [['路线详情', 'Route details']],
  },
  {
    name: ['城市指南 · 终版', 'City Guide · Final'],
    days: 6,
    mine: true,
    type: 'frame',
    icon: LayoutTemplate,
    screens: [['城市指南', 'City Guide']],
  },
  {
    name: ['城市漫游 · 终版', 'City Walk · Final'],
    days: 3,
    mine: true,
    type: 'project',
    icon: Folder,
    screens: [['漫游首页', 'City Walk home'], ['街区导览', 'Neighborhood guide'], ['旅行手记', 'Trip journal']],
  },
  {
    name: ['夏日书单', 'Summer reading'],
    days: 9,
    mine: false,
    type: 'project',
    icon: Folder,
    screens: [['本月推荐', 'Monthly picks'], ['我的书单', 'My reading list']],
  },
  {
    name: ['音乐播放器', 'Music player'],
    days: 13,
    mine: false,
    type: 'frame',
    icon: Smartphone,
    screens: [['正在播放', 'Now playing']],
    kind: 'mobile',
  },
]

const filterOptions: { label: Label; accepts: (item: RecordItem) => boolean }[] = [
  { label: ['仅我的项目', 'My projects'], accepts: (item: RecordItem) => item.mine },
  { label: ['最近 7 天', 'Last 7 days'], accepts: (item: RecordItem) => item.days <= 7 },
  { label: ['画板', 'Frames'], accepts: (item: RecordItem) => item.type === 'frame' },
]

function ProjectSearch({ open }: { open: Open }) {
  const { t } = useTomoLocale()
  // Localize the default query only until the user starts typing.
  const [customQuery, setQuery] = useState<string>()
  const query = customQuery ?? t('城市漫游 终版', 'City Walk Final')
  const [filters, setFilters] = useState(filterOptions)
  const input = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const words = query
    .toLowerCase()
    .trim()
    .split(/[\s·]+/)
    .filter(Boolean)
  const score = (item: RecordItem) => {
    const terms = item.name.join(' ').toLowerCase()
    return words.filter((word) => terms.includes(word)).length
  }
  const matches = (item: RecordItem) => score(item) === words.length
  const hits = records.filter((item) => matches(item) && filters.every((filter) => filter.accepts(item)))
  const related = records.filter((item) => !matches(item)).sort((a, b) => score(b) - score(a))
  const items = hits.length ? hits : (related.length ? related : records).slice(0, 3)
  return (
    <div className="friends-search">
      <form
        role="search"
        aria-label={t('项目搜索', 'Project search')}
        onSubmit={(event) => {
          event.preventDefault()
          heading.current?.focus()
        }}
      >
        <InputGroup className="friends-query">
          <Search size={20} />
          <Input
            ref={input}
            value={query}
            aria-label={t('搜索项目和画板', 'Search projects and frames')}
            autoComplete="off"
            placeholder={t('搜索项目和画板', 'Search projects and frames')}
            maxLength={64}
            onChange={(event) => setQuery(event.target.value)}
          />
          <IconButton
            label={t('清空关键词', 'Clear search')}
            disabled={!query}
            onClick={() => {
              setQuery('')
              input.current?.focus()
            }}
          >
            <X size={16} />
          </IconButton>
          <IconButton type="submit" label={t('搜索', 'Search')}>
            <CornerDownLeft size={17} />
          </IconButton>
        </InputGroup>
      </form>
      {!hits.length && (
        <>
          <TomoIllustration className="friends-art" loading="lazy" scene="search"
            alt={t('Tomo 透过蓝色放大镜寻找线索', 'Tomo looks through a blue magnifying glass')} />
          <h2>{t('没有找到匹配的项目', 'No matching projects')}</h2>
          <p>
            {filters.length
              ? t('试试移除筛选条件，或从相近项目中选择。', 'Remove a filter or try a related project.')
              : t('试试更短的关键词，或从下方项目中选择。', 'Try a shorter search or choose a project below.')}
          </p>
        </>
      )}
      {filters.length > 0 && (
        <div className="friends-filters" role="group" aria-label={t('当前筛选条件', 'Active filters')}>
          {filters.map((option) => (
            <Button
              key={option.label[0]}
              variant="outline"
              aria-label={t('移除筛选 · ', 'Remove filter · ') + t(...option.label)}
              onClick={() => {
                setFilters(filters.filter((filter) => filter !== option))
                input.current?.focus({ preventScroll: true })
              }}
            >
              {t(...option.label)}
              <X size={13} />
            </Button>
          ))}
          <Button
            variant="ghost"
            onClick={() => {
              setFilters([])
              heading.current?.focus()
            }}
          >
            {t('清除筛选', 'Clear filters')}
          </Button>
        </div>
      )}
      <Surface className="friends-results">
        <div className="between">
          <h3 ref={heading} aria-live="polite" tabIndex={-1}>
            {hits.length
              ? t('搜索结果 · ', 'Results · ') + hits.length
              : items.some(score) ? t('你可能在找', 'Related projects') : t('最近项目', 'Recent projects')}
          </h3>
          <Button
            variant="ghost"
            onClick={() => {
              setQuery(undefined)
              setFilters(filterOptions)
            }}
          >
            <RotateCcw size={14} />
            {t('重置', 'Reset')}
          </Button>
        </div>
        {items.map((item) => (
          <button type="button" key={item.name[0]} onClick={(event) => open(item, event.currentTarget)}>
            <span>
              <item.icon size={17} />
            </span>
            {t(...item.name)}
            <small>
              {item.type === 'project' ? t('项目', 'Project') : t('画板', 'Frame')} · {item.days} {t('天前', 'days ago')}
            </small>
            <ChevronRight size={16} />
          </button>
        ))}
      </Surface>
    </div>
  )
}
