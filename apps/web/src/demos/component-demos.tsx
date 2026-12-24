import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import {
  Bookmark,
  Check,
  Copy,
  Eye,
  EyeOff,
  Folder,
  House,
  Plus,
  Search,
  Settings,
  Share2,
  Trash2,
  User,
  X,
} from 'lucide-react'
import {
  Accordion,
  Alert,
  AlertDialog,
  Avatar,
  AvatarStack,
  Badge,
  Button,
  Card,
  CardContent,
  CardTitle,
  Checkbox,
  CodeBlock,
  Collapsible,
  Combobox,
  ContextMenu,
  CopyButton,
  CopyField,
  Dialog,
  DropdownMenu,
  EmptyState,
  Field,
  IconButton,
  Input,
  InputGroup,
  Kbd,
  Label,
  MeterBar,
  MobileTabBar,
  Popover,
  Progress,
  SegmentedControl,
  Select,
  Separator,
  Sheet,
  Skeleton,
  Slider,
  Spinner,
  StatCard,
  StepPipeline,
  Switch,
  Table,
  Tabs,
  Textarea,
  Toast,
  Tooltip,
  useToast,
  type ButtonProps,
  type Side,
  type Tone,
} from '@tomo-design/ui'
import type { SurfaceMaterial } from '@tomo-design/tokens'
import { useLanguage } from '../locale'

const portrait =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#a5dfd6"/><circle cx="32" cy="25" r="13" fill="#256563"/><circle cx="32" cy="65" r="25" fill="#256563"/></svg>',
  )

function ButtonMatrixDemo() {
  const { t } = useLanguage()
  const { toast } = useToast()
  const [submitState, setSubmitState] = useState<'idle' | 'loading' | 'sent'>('idle')
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  function handleSend() {
    if (submitState === 'loading') return
    if (submitState === 'sent') {
      setSubmitState('idle')
      return
    }
    setSubmitState('loading')
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setSubmitState('sent'), 500)
  }

  return (
    <div className="flex w-full flex-col items-center gap-2.5">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button variant="primary" loading={submitState === 'loading'} onClick={handleSend}>
          {submitState === 'sent' ? (
            <>
              <Check size={15} />
              {t('已发送', 'Sent')}
            </>
          ) : (
            t('发送报告', 'Send report')
          )}
        </Button>
        <Button variant="secondary" onClick={() => toast({ title: t('已保存草稿', 'Draft saved') })}>
          {t('保存草稿', 'Save draft')}
          <Kbd>⌘S</Kbd>
        </Button>
        <Button
          variant="outline"
          onClick={() => toast({ title: t('已打开实时预览', 'Live preview opened') })}
        >
          {t('预览', 'Preview')}
        </Button>
        <Button variant="ghost" onClick={() => toast({ title: t('已取消当前操作', 'Action canceled') })}>
          {t('取消', 'Cancel')}
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button variant="destructive" onClick={() => toast({ title: t('已移至回收站', 'Moved to trash') })}>
          {t('删除', 'Delete')}
        </Button>
        <Button
          variant="accent"
          onClick={() => toast({ title: t('正在同步至工作区', 'Syncing to workspace') })}
        >
          {t('同步', 'Sync')}
        </Button>
        <Button variant="secondary" onClick={() => toast({ title: t('已准备导出文件', 'Export ready') })}>
          {t('导出', 'Export')}
        </Button>
        <Button variant="secondary" disabled>
          {t('待审批', 'Pending approval')}
        </Button>
      </div>
    </div>
  )
}

function IconButtonBarDemo() {
  const { t } = useLanguage()
  const { toast } = useToast()
  const [starred, setStarred] = useState(true)
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5">
      <IconButton
        label={starred ? t('取消收藏', 'Remove from favorites') : t('收藏', 'Add to favorites')}
        aria-pressed={starred}
        variant={starred ? 'accent' : 'secondary'}
        onClick={() => setStarred((prev) => !prev)}
      >
        <Bookmark size={17} fill={starred ? 'currentColor' : 'none'} />
      </IconButton>
      <IconButton
        label={copied ? t('已复制链接', 'Link copied') : t('复制链接', 'Copy link')}
        variant="secondary"
        onClick={() => {
          setCopied(true)
          clearTimeout(timerRef.current)
          timerRef.current = setTimeout(() => setCopied(false), 1600)
        }}
      >
        {copied ? <Check size={17} /> : <Copy size={17} />}
      </IconButton>
      <IconButton
        label={t('分享', 'Share')}
        variant="secondary"
        onClick={() => toast({ title: t('已生成分享链接', 'Share link created') })}
      >
        <Share2 size={17} />
      </IconButton>
      <IconButton
        label={t('设置', 'Settings')}
        variant="outline"
        onClick={() => toast({ title: t('已打开偏好设置', 'Preferences opened') })}
      >
        <Settings size={17} />
      </IconButton>
      <IconButton
        label={t('删除', 'Delete')}
        variant="destructive"
        onClick={() => toast({ title: t('已移至废纸篓', 'Moved to trash') })}
      >
        <Trash2 size={17} />
      </IconButton>
    </div>
  )
}

function InputGroupDemo() {
  const { t } = useLanguage()
  const [query, setQuery] = useState('')
  const [email, setEmail] = useState('lin@tomo.design')
  const [password, setPassword] = useState('tomo-glass-2026')
  const [revealed, setRevealed] = useState(false)
  const emailInvalid = email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

  return (
    <div className="grid w-full gap-3">
      <InputGroup>
        <Search size={15} />
        <Input
          aria-label={t('搜索项目', 'Search projects')}
          type="search"
          placeholder={t('搜索项目或命令…', 'Search projects or commands…')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <IconButton size="sm" label={t('清空搜索', 'Clear search')} onClick={() => setQuery('')}>
            <X size={14} />
          </IconButton>
        )}
        <Kbd>⌘K</Kbd>
      </InputGroup>
      <Field
        label={t('工作邮箱', 'Work email')}
        error={emailInvalid ? t('请输入有效的邮箱地址', 'Enter a valid email address') : undefined}
        description={
          !emailInvalid ? t('用于接收评审与构建通知', 'Receive review and build notifications') : undefined
        }
      >
        <Input
          type="email"
          placeholder="name@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </Field>
      <InputGroup>
        <Input
          aria-label={t('访问口令', 'Passphrase')}
          type={revealed ? 'text' : 'password'}
          placeholder={t('输入访问口令', 'Enter your passphrase')}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <IconButton
          size="sm"
          label={revealed ? t('隐藏密码', 'Hide password') : t('显示密码', 'Show password')}
          aria-pressed={revealed}
          onClick={() => setRevealed((prev) => !prev)}
        >
          {revealed ? <EyeOff size={15} /> : <Eye size={15} />}
        </IconButton>
      </InputGroup>
    </div>
  )
}

function TriStateCheckboxDemo() {
  const { t } = useLanguage()
  const [allowComment, setAllowComment] = useState(true)
  const [allowExport, setAllowExport] = useState(false)
  const allChecked = allowComment && allowExport
  const someChecked = (allowComment || allowExport) && !allChecked

  return (
    <div className="grid w-full max-w-[260px] gap-2.5">
      <Label>
        <Checkbox
          checked={allChecked}
          indeterminate={someChecked}
          onCheckedChange={(checked) => {
            setAllowComment(checked)
            setAllowExport(checked)
          }}
        />
        {t('共享给团队', 'Share with the team')}
      </Label>
      <div className="ml-2 grid gap-2 border-l border-border-soft pl-5">
        <Label className="font-normal text-muted-foreground">
          <Checkbox checked={allowComment} onCheckedChange={setAllowComment} />
          {t('允许评论与批注', 'Allow comments and annotations')}
        </Label>
        <Label className="font-normal text-muted-foreground">
          <Checkbox checked={allowExport} onCheckedChange={setAllowExport} />
          {t('允许导出 .tomo 文件', 'Allow .tomo export')}
        </Label>
      </div>
    </div>
  )
}

function SwitchSettingsCardDemo() {
  const { t } = useLanguage()
  const [master, setMaster] = useState(true)
  const [push, setPush] = useState(true)
  const [quiet, setQuiet] = useState(false)

  return (
    <Card className="w-full gap-3 p-4">
      <label className="flex cursor-pointer items-center justify-between gap-3">
        <span className="grid gap-0.5">
          <span className="font-medium">{t('消息通知', 'Notifications')}</span>
          <span className="text-[.86em] text-muted-foreground">
            {master
              ? t('已开启全部工作区提醒', 'All workspace alerts are on')
              : t('已暂停所有提醒', 'All alerts paused')}
          </span>
        </span>
        <Switch aria-label={t('消息通知', 'Notifications')} checked={master} onCheckedChange={setMaster} />
      </label>
      <Separator />
      <label className="flex cursor-pointer items-center justify-between gap-3">
        <span className={master ? 'text-[.94em]' : 'text-[.94em] text-muted-foreground'}>
          {t('实时推送', 'Push notifications')}
        </span>
        <Switch
          aria-label={t('实时推送', 'Push notifications')}
          disabled={!master}
          checked={master && push}
          onCheckedChange={setPush}
        />
      </label>
      <label className="flex cursor-pointer items-center justify-between gap-3">
        <span className={master ? 'text-[.94em]' : 'text-[.94em] text-muted-foreground'}>
          {t('夜间免打扰', 'Quiet hours')}
        </span>
        <Switch
          aria-label={t('夜间免打扰', 'Quiet hours')}
          disabled={!master}
          checked={master && quiet}
          onCheckedChange={setQuiet}
        />
      </label>
    </Card>
  )
}

function SliderComboDemo({ variant }: { variant?: string }) {
  const { t } = useLanguage()
  const [range, setRange] = useState<number[]>([240, 760])
  const [amount, setAmount] = useState(64)

  if (variant === 'range') {
    return (
      <div className="grid w-full min-w-[min(240px,100%)] max-w-[360px] gap-2">
        <div className="flex items-center justify-between gap-3 text-[.9em]">
          <span className="font-medium">{t('预算区间', 'Budget range')}</span>
          <span className="whitespace-nowrap text-muted-foreground tabular-nums">
            ¥{range[0]} – ¥{range[1]}
          </span>
        </div>
        <Slider<readonly number[]>
          label={t('预算区间', 'Budget range')}
          thumbLabels={[t('预算区间 最小值', 'Minimum budget'), t('预算区间 最大值', 'Maximum budget')]}
          min={0}
          max={1000}
          step={20}
          value={range}
          onValueChange={(next) => setRange([...next])}
          getAriaValueText={(formatted) => '¥' + formatted}
        />
      </div>
    )
  }

  if (variant) {
    return (
      <div className="grid w-full max-w-[360px] justify-items-center gap-2">
        <Slider
          orientation={variant === 'vertical' ? 'vertical' : 'horizontal'}
          value={amount}
          label={t('音量', 'Volume')}
          onValueChange={setAmount}
        />
        <small className="text-muted-foreground tabular-nums">{amount}%</small>
      </div>
    )
  }

  return (
    <div className="grid w-full min-w-[min(240px,100%)] max-w-[360px] gap-4">
      <div className="grid gap-1.5">
        <div className="flex items-center justify-between gap-3 text-[.9em]">
          <span className="font-medium">{t('预算区间', 'Budget range')}</span>
          <span className="whitespace-nowrap text-muted-foreground tabular-nums">
            ¥{range[0]} – ¥{range[1]}
          </span>
        </div>
        <Slider<readonly number[]>
          label={t('预算区间', 'Budget range')}
          thumbLabels={[t('预算区间 最小值', 'Minimum budget'), t('预算区间 最大值', 'Maximum budget')]}
          min={0}
          max={1000}
          step={20}
          value={range}
          onValueChange={(next) => setRange([...next])}
          getAriaValueText={(formatted) => '¥' + formatted}
        />
      </div>
      <div className="grid gap-1.5">
        <div className="flex items-center justify-between gap-3 text-[.9em]">
          <span className="font-medium">{t('渲染质量', 'Render quality')}</span>
          <span className="whitespace-nowrap text-muted-foreground tabular-nums">{amount}%</span>
        </div>
        <Slider
          label={t('渲染质量', 'Render quality')}
          min={0}
          max={100}
          value={amount}
          onValueChange={setAmount}
        />
      </div>
    </div>
  )
}

function SelectRoleDemo() {
  const { t } = useLanguage()
  const roleOptions = [
    { value: 'editor', label: t('可编辑', 'Can edit') },
    { value: 'commenter', label: t('仅评论', 'Can comment') },
    { value: 'viewer', label: t('仅查看', 'Can view') },
  ] as const
  const roleDescriptions: Record<string, string> = {
    editor: t(
      '可修改画板、调整设计令牌并导出 .tomo。',
      'Edit frames, adjust design tokens and export .tomo files.',
    ),
    commenter: t(
      '可添加区域批注与回复讨论，不可修改画板内容。',
      'Add comments to an area and reply in threads. Frames are read-only.',
    ),
    viewer: t(
      '仅可浏览预览与复制代码，不可更改项目配置。',
      'View previews and copy code. Project settings are read-only.',
    ),
  }

  const [role, setRole] = useState<string>('editor')
  return (
    <div className="grid w-full gap-2">
      <Select
        label={t('协作者权限', 'Collaborator access')}
        options={roleOptions}
        value={role}
        onValueChange={(next) => {
          if (next) setRole(next)
        }}
        className="w-full"
      />
      <p className="text-[.88em] text-muted-foreground">{roleDescriptions[role]}</p>
    </div>
  )
}

function SegmentedShowcaseDemo() {
  const { t, locale } = useLanguage()
  const segmentOptions = [
    { value: 'overview', label: t('概览', 'Overview') },
    { value: 'analytics', label: t('分析', 'Stats') },
    { value: 'members', label: t('成员', 'Team') },
    { value: 'settings', label: t('设置', 'Settings') },
  ] as const
  const segmentHints: Record<string, string> = {
    overview: t('当前视图：项目概览与最近同步动态', 'Project overview and recent sync activity'),
    analytics: t('当前视图：7 日调用趋势与写入分布', 'Calls and writes over the past 7 days'),
    members: t('当前视图：8 位协作者与访问权限', 'Access permissions for 8 collaborators'),
    settings: t('当前视图：外观预设与导出偏好', 'Theme presets and export preferences'),
  }

  const [segment, setSegment] = useState('overview')
  return (
    <div className="grid w-full justify-items-center gap-3">
      <SegmentedControl
        label={t('工作区模块', 'Workspace view')}
        className={
          locale === 'en' ? 'max-w-full [&_[role=radio]]:px-1.5 [&_[role=radio]]:text-[.88em]' : undefined
        }
        options={segmentOptions}
        value={segment}
        onValueChange={setSegment}
      />
      <p className="text-center text-[.88em] text-muted-foreground">{segmentHints[segment]}</p>
    </div>
  )
}

function DialogFormDemo({ controlled }: { controlled: boolean }) {
  const { t } = useLanguage()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [editedName, setProjectName] = useState<string>()
  const [editedSummary, setSummary] = useState<string>()
  const projectName = editedName ?? t('产品设计系统', 'Product design system')
  const summary =
    editedSummary ??
    t('统一桌面与移动端的玻璃材质与间距', 'Use consistent glass and spacing on desktop and mobile')

  const formContent = (
    <div className="grid gap-3">
      <Field label={t('项目名称', 'Project name')}>
        <Input
          aria-label={t('项目名称', 'Project name')}
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
        />
      </Field>
      <Field label={t('项目说明', 'Description')}>
        <Input
          aria-label={t('项目说明', 'Description')}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
      </Field>
    </div>
  )

  return (
    <Dialog
      {...(controlled ? { open, onOpenChange: setOpen } : {})}
      trigger={t('编辑项目', 'Edit project')}
      title={t('编辑项目', 'Edit project')}
      description={t(
        '修改名称与说明后会同步更新工作区标题。',
        'Changes to the name and description update the workspace title.',
      )}
      footer={
        <>
          <Button
            variant="secondary"
            onClick={() => {
              if (controlled) setOpen(false)
              else toast({ title: t('已放弃修改', 'Changes discarded') })
            }}
          >
            {t('取消', 'Cancel')}
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              toast({
                title: t('已保存项目', 'Project saved'),
                description: projectName || t('未命名项目', 'Untitled project'),
              })
              if (controlled) setOpen(false)
            }}
          >
            {t('保存更改', 'Save changes')}
          </Button>
        </>
      }
    >
      {formContent}
    </Dialog>
  )
}

export function ComponentDemo({ slug, variant: v }: { slug: string; variant?: string }) {
  const { t, locale } = useLanguage()
  const id = useId(),
    { toast } = useToast()
  const [enabled, toggle] = useState(false),
    [value, setValue] = useState('recent'),
    [amount, setAmount] = useState(64)
  const lists = [
    { value: 'design', label: t('设计系统', 'Design system') },
    { value: 'prototype', label: t('交互原型', 'Interactive prototype') },
    { value: 'workbench', label: t('工作台', 'Workbench') },
  ]
  const tabs = [
    {
      value: 'recent',
      label: t('最近', 'Recent'),
      content: t('刚刚更新了设计系统。', 'The design system was just updated.'),
    },
    { value: 'star', label: t('收藏', 'Favorites'), content: t('2 个已收藏的项目', '2 favorite projects') },
  ]
  const richTabs = [
    {
      value: 'overview',
      label: t('概览', 'Overview'),
      content: t('已同步 35 个原语与 56 个业务区块。', 'Synced 35 components and 56 blocks.'),
    },
    {
      value: 'components',
      label: t('组件', 'Components'),
      content: t('支持 Standard、Glass 与 Studio 三套外观。', 'Choose from Standard, Glass and Studio.'),
    },
    {
      value: 'tokens',
      label: t('令牌', 'Tokens'),
      content: t(
        '9 维外观变量与 Tomo 画板实时对齐。',
        'All nine theme settings stay in sync with Tomo frames.',
      ),
    },
  ]
  const badgeLabels: Record<Tone, string> = {
    default: t('草稿', 'Draft'),
    accent: t('新版本', 'New version'),
    success: t('已同步', 'Synced'),
    warning: t('待审核', 'In review'),
    danger: t('同步失败', 'Sync failed'),
  }

  const tone = (v ?? 'success') as Tone
  const controlled = v === 'controlled' ? { value, onValueChange: setValue } : {}
  const menu = [
    { label: t('复制副本', 'Duplicate'), onSelect: () => toast({ title: t('已创建副本', 'Copy created') }) },
    {
      label: t('移至归档', 'Archive'),
      disabled: v === 'disabled',
      destructive: v === 'destructive',
      onSelect: () => toast({ title: t('已归档', 'Archived') }),
    },
  ]
  const demo: Record<string, () => ReactNode> = {
    button: () =>
      v ? (
        <Button variant={v as ButtonProps['variant']} onClick={() => toggle(!enabled)}>
          {enabled ? (
            <>
              <Check size={16} />
              {t('已创建', 'Created')}
            </>
          ) : (
            <>
              <Plus size={16} />
              {t('新建项目', 'New project')}
            </>
          )}
        </Button>
      ) : (
        <ButtonMatrixDemo />
      ),
    'icon-button': () =>
      v ? (
        <IconButton
          label={t('收藏', 'Favorite')}
          aria-pressed={enabled}
          onClick={() => toggle(!enabled)}
          variant={v as ButtonProps['variant']}
        >
          <Bookmark size={18} fill={enabled ? 'currentColor' : 'none'} />
        </IconButton>
      ) : (
        <IconButtonBarDemo />
      ),
    badge: () =>
      v ? (
        <Badge variant={tone}>{badgeLabels[tone]}</Badge>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Badge variant="success">{badgeLabels.success}</Badge>
          <Badge variant="accent">{badgeLabels.accent}</Badge>
          <Badge variant="warning">{badgeLabels.warning}</Badge>
          <Badge variant="default">{badgeLabels.default}</Badge>
          <Badge variant="danger">{badgeLabels.danger}</Badge>
        </div>
      ),
    avatar: () =>
      v === 'stack' ? (
        <AvatarStack>
          <Avatar alt="Alan" src={portrait} />
          <Avatar alt={t('林', 'Lin')} />
          <Avatar alt="JY" />
        </AvatarStack>
      ) : v ? (
        <Avatar alt={t('林墨', 'Lin Mo')} src={v === 'image' ? portrait : undefined} />
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-4">
          <AvatarStack>
            <Avatar alt="Alan" src={portrait} />
            <Avatar
              alt={t('林溪', 'Lin Xi')}
              fallback={t('林', 'LX')}
              style={{ background: 'var(--series-1)', color: 'var(--on-feature)' }}
            />
            <Avatar
              alt={t('周言', 'Zhou Yan')}
              fallback="ZY"
              style={{ background: 'var(--series-2)', color: 'var(--on-feature)' }}
            />
            <Avatar
              alt="Kai"
              fallback="KA"
              style={{ background: 'var(--series-3)', color: 'var(--on-feature)' }}
            />
          </AvatarStack>
          <Separator orientation="vertical" className="h-7" />
          <div className="flex items-center gap-2.5">
            <Avatar alt={t('林墨', 'Lin Mo')} src={portrait} />
            <Avatar alt={t('陈舟', 'Chen Zhou')} fallback={t('陈', 'C')} />
          </div>
        </div>
      ),
    card: () => (
      <Card material={v as SurfaceMaterial}>
        <CardTitle>{t('产品设计', 'Product design')}</CardTitle>
        <CardContent>{t('3 个项目 · 8 位协作者', '3 projects · 8 collaborators')}</CardContent>
      </Card>
    ),
    input: () =>
      v ? (
        <Input
          aria-label={t('项目', 'Project')}
          type={v}
          placeholder={
            v === 'email'
              ? 'name@example.com'
              : v === 'search'
                ? t('搜索项目…', 'Search projects…')
                : v === 'password'
                  ? t('输入密码', 'Enter a password')
                  : t('输入项目名称', 'Enter a project name')
          }
        />
      ) : (
        <InputGroupDemo />
      ),
    textarea: () => (
      <Textarea
        aria-label={t('备注', 'Notes')}
        rows={3}
        disabled={v === 'disabled'}
        aria-invalid={v === 'invalid'}
        placeholder={t('补充这次更新的内容…', 'Describe this update…')}
      />
    ),
    label: () => (
      <div className="grid gap-2">
        <Label htmlFor={id}>{t('项目名称', 'Project name')}</Label>
        {v !== 'standalone' && <Input id={id} placeholder={t('设计系统', 'Design system')} />}
      </div>
    ),
    checkbox: () =>
      v ? (
        <Label>
          <Checkbox defaultChecked={v === 'checked'} indeterminate={v === 'indeterminate'} />
          {t('共享给团队', 'Share with the team')}
        </Label>
      ) : (
        <TriStateCheckboxDemo />
      ),
    switch: () =>
      v ? (
        <Label>
          <Switch defaultChecked={v !== 'off'} disabled={v === 'disabled'} />
          {t('自动保存', 'Autosave')}
        </Label>
      ) : (
        <SwitchSettingsCardDemo />
      ),
    slider: () => <SliderComboDemo variant={v} />,
    select: () =>
      v ? (
        <Select
          label={t('项目', 'Project')}
          placeholder={t('请选择', 'Select a project')}
          options={lists}
          defaultValue={v === 'selected' ? lists[0].value : null}
          disabled={v === 'disabled'}
        />
      ) : (
        <SelectRoleDemo />
      ),
    combobox: () => (
      <Combobox
        label={t('项目', 'Project')}
        options={v === 'empty' ? [] : lists}
        defaultValue={v === 'selected' ? lists[0].value : null}
      />
    ),
    tabs: () =>
      v ? (
        <Tabs items={tabs} variant={v === 'pill' ? 'pill' : 'underline'} {...controlled} />
      ) : (
        <Tabs
          items={richTabs}
          className={
            locale === 'en'
              ? 'min-w-0 [&_[role=tablist]]:flex-wrap [&_[role=tablist]]:gap-x-2 [&_[role=tablist]]:text-[.9em]'
              : undefined
          }
        />
      ),
    'mobile-tab-bar': () => (
      <MobileTabBar
        className="w-full"
        items={[
          { key: 'recent', label: t('首页', 'Home'), icon: v !== 'text' && <House size={18} /> },
          { key: 'files', label: t('项目', 'Projects'), icon: v !== 'text' && <Folder size={18} /> },
          {
            key: 'star',
            label: t('收藏', 'Saved'),
            icon: v !== 'text' && <Bookmark size={18} />,
            disabled: v === 'disabled',
          },
          { key: 'me', label: t('我的', 'Profile'), icon: v !== 'text' && <User size={18} /> },
        ]}
        activeKey={v === 'controlled' ? value : undefined}
        onNavigate={setValue}
      />
    ),
    'segmented-control': () =>
      v ? (
        <SegmentedControl
          options={tabs.map(({ label, value: val }) => ({ label, value: val }))}
          {...controlled}
        />
      ) : (
        <SegmentedShowcaseDemo />
      ),
    dialog: () => <DialogFormDemo controlled={v !== 'uncontrolled'} />,
    'alert-dialog': () => (
      <AlertDialog
        trigger={v === 'destructive' ? t('移除项目', 'Remove project') : t('提交更改', 'Submit changes')}
        title={
          v === 'destructive'
            ? t('确定移除项目？', 'Remove this project?')
            : t('提交这次更改？', 'Submit these changes?')
        }
        confirmLabel={v === 'destructive' ? t('移除', 'Remove') : t('提交', 'Submit')}
        onConfirm={() => toast({ title: t('已确认', 'Confirmed') })}
      />
    ),
    sheet: () => (
      <Sheet
        side={v as Side}
        trigger={t('筛选项目', 'Filter projects')}
        title={t('筛选项目', 'Filter projects')}
      >
        <Label>
          <Checkbox />
          {t('仅显示我的项目', 'Only show my projects')}
        </Label>
      </Sheet>
    ),
    popover: () => (
      <Popover
        side={v as Side}
        trigger={t('项目详情', 'Project details')}
        title={t('设计系统', 'Design system')}
      >
        {t('林墨于 5 分钟前更新', 'Updated by Lin Mo 5 minutes ago')}
      </Popover>
    ),
    'dropdown-menu': () => <DropdownMenu trigger={t('更多操作', 'More actions')} items={menu} />,
    'context-menu': () => (
      <ContextMenu items={menu}>
        <div className="rounded-control border border-dashed border-border p-4">
          {v === 'keyboard'
            ? t('聚焦后按 Shift + F10', 'Focus here and press Shift + F10')
            : t('右键或长按此处', 'Right-click or press and hold here')}
        </div>
      </ContextMenu>
    ),
    tooltip: () => (
      <Tooltip content={t('将当前项目添加到收藏', 'Add this project to favorites')} side={v as Side}>
        {t('悬停查看提示', 'Hover for a tip')}
      </Tooltip>
    ),
    toast: () =>
      v === 'queue' || enabled ? (
        <Button
          onClick={() =>
            v === 'queue'
              ? toast({
                  title: t('已保存', 'Saved'),
                  description: t('所有更改均已同步。', 'All changes synced.'),
                })
              : toggle(false)
          }
        >
          {t('显示通知', 'Show notification')}
        </Button>
      ) : (
        <Toast
          title={t('已保存', 'Saved')}
          description={t('所有更改均已同步。', 'All changes synced.')}
          onClose={() => toggle(true)}
        />
      ),
    alert: () => (
      <Alert title={badgeLabels[tone]} variant={tone}>
        {t('查看项目的最新状态。', 'Check the latest project status.')}
      </Alert>
    ),
    progress: () => (
      <div className="grid w-full gap-3">
        <Progress value={v === 'indeterminate' ? null : amount} label={t('导入项目', 'Import project')} />
        {v !== 'indeterminate' && (
          <button onClick={() => setAmount((amount + 10) % 101)}>
            {t('导入进度', 'Import progress')} {amount}%　+10
          </button>
        )}
      </div>
    ),
    skeleton: () => <Skeleton className={v === 'block' ? 'h-20 w-full' : 'w-full'} />,
    separator: () => (
      <div className={'flex w-full justify-center gap-3 ' + (v === 'vertical' ? '' : 'flex-col')}>
        {t('设计', 'Design')}
        <Separator orientation={v === 'vertical' ? 'vertical' : 'horizontal'} />
        {t('开发', 'Development')}
      </div>
    ),
    collapsible: () =>
      v === 'accordion' ? (
        <Accordion items={tabs.map(({ value, label, content }) => ({ value, title: label, content }))} />
      ) : (
        <Collapsible defaultOpen={v !== 'closed'} trigger={t('版本说明', 'Release notes')}>
          {t('新增工作区和项目筛选。', 'Added filters for workspaces and projects.')}
        </Collapsible>
      ),
    table: () =>
      v === 'composed' ? (
        <Table>
          <tbody>
            <tr>
              <td>{t('设计系统', 'Design system')}</td>
              <td>
                <Badge>{t('草稿', 'Draft')}</Badge>
              </td>
            </tr>
          </tbody>
        </Table>
      ) : (
        <Table
          headers={[t('项目', 'Project'), t('状态', 'Status')]}
          rows={[
            [lists[0].label, t('已发布', 'Published')],
            [lists[1].label, t('草稿', 'Draft')],
          ]}
        />
      ),
    kbd: () => (
      <div className="row">
        {v !== 'key' && <Kbd>⌘</Kbd>}
        <Kbd>K</Kbd>
      </div>
    ),
    'stat-card': () => (
      <StatCard
        label={t('本周请求', 'Requests this week')}
        value="8,640"
        unit={t('次', 'requests')}
        tone="success"
        delta="+12%"
        caption={t('与上周同期相比', 'Compared with the same period last week')}
        loading={v === 'loading'}
      />
    ),
    'copy-field': () => (
      <CopyField
        label={v === 'secret' ? t('邀请口令', 'Invite code') : t('项目编号', 'Project ID')}
        value="project-042"
        secret={v === 'secret'}
      />
    ),
    'step-pipeline': () => (
      <StepPipeline
        compact={v === 'compact'}
        pulse={v !== 'steady'}
        steps={[
          { id: 'prepare', label: t('准备', 'Prepare'), status: 'done', detail: t('已完成', 'Done') },
          {
            id: 'sync',
            label: t('同步', 'Sync'),
            status: v === 'error' || v === 'warning' ? v : 'active',
            detail:
              v === 'error'
                ? t('连接失败', 'Connection failed')
                : v === 'warning'
                  ? t('等待重试', 'Retry pending')
                  : '8 / 12',
          },
          { id: 'check', label: t('校验', 'Verify'), status: 'pending', detail: t('未开始', 'Pending') },
        ]}
      />
    ),
    'meter-bar': () =>
      v === 'segments' ? (
        <MeterBar
          label={t('存储构成', 'Storage breakdown')}
          segments={[
            { id: 'image', label: t('图片', 'Images'), value: 6, detail: '6 GB' },
            { id: 'video', label: t('视频', 'Videos'), value: 3, detail: '3 GB' },
            { id: 'other', label: t('其他', 'Other'), value: 1, detail: '1 GB' },
          ]}
        />
      ) : (
        <MeterBar label={t('存储空间', 'Storage')} value={v === 'danger' ? 94 : v === 'warning' ? 80 : 64} />
      ),
    spinner: () => <Spinner label={t('加载中', 'Loading')} />,
    accordion: () => (
      <Accordion items={tabs.map(({ value, label, content }) => ({ value, title: label, content }))} />
    ),
    'empty-state': () => <EmptyState title={t('还没有项目', 'No projects yet')} />,
    'copy-button': () => <CopyButton text="Tomo UI" />,
    'code-block': () => <CodeBlock code="<Button>保存</Button>" language="tsx" />,
  }
  return (
    <div data-name="示例" className="sample">
      {demo[slug]?.() ?? <EmptyState title={t('暂无示例', 'No example available')} />}
    </div>
  )
}
