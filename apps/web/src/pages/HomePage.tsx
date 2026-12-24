import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowRight, Bot, Box, Boxes, ChevronDown, ChevronRight, CodeXml, Download, FileStack,
  Hash, Monitor, MousePointer2, PenTool, Smartphone, Square, Terminal, Type,
} from 'lucide-react'
import {
  AvatarStack,
  Badge,
  Button,
  Card,
  CardTitle,
  Popover,
  Progress,
  SegmentedControl,
  Slider,
  Switch,
  Tabs,
  useToast,
  useTomoAppearance,
} from '@tomo-design/ui'
import {
  AgentRoster,
  ApprovalRequest,
  UsageOverview,
  ToolExecution,
  ReasoningPanel,
  CitationsPanel,
} from '@tomo-design/blocks'
import { useLanguage } from '../locale'
import { useCliRelease } from '../cli-release'
import { SiteUpdate } from '../components/Shell'
import { catalogs } from '../catalog'
import { friends, TomoAvatar, TomoIllustration, useFriend } from '../components/brand'

const channels = [
  {
    icon: Box,
    name: 'React Package',
    code: '@tomo-design/*',
    text: ['按需引入组件、业务区块和模板，共用一套外观变量。', 'Build with components, blocks and templates that share the same theme.'],
    path: '/docs/installation',
  },
  {
    icon: Boxes,
    name: 'shadcn Registry',
    code: '/r/{slug}.json',
    text: ['用 CLI 把源码添加到项目，再按需修改。', 'Add source files with the CLI and customize them in your project.'],
    path: '/docs/installation',
  },
  {
    icon: FileStack,
    name: 'Tomo',
    code: '.tomo',
    text: ['导出设计稿，在 Tomo 中继续编辑图层和设计变量。', 'Export a design and edit its layers and tokens in Tomo.'],
    path: '/docs/tomo',
  },
  {
    icon: CodeXml,
    name: 'MCP Server + Skill',
    code: '/llms.txt',
    text: ['让 AI 检索组件、读取示例，生成与你的项目一致的界面。', 'Find components, read examples and fetch Tomo artwork from your AI tools.'],
    path: '/docs/ai',
  },
]
function Controls() {
  const { t } = useLanguage()
  const [value, setValue] = useState(68),
    [auto, setAuto] = useState(true),
    [range, setRange] = useState('本周')
  const { toast } = useToast()
  const ranges = [
    { value: '今天', label: t('今天', 'Today') },
    { value: '本周', label: t('本周', 'Week') },
    { value: '全部', label: t('全部', 'All') },
  ]
  return (
    <Card className="wall-controls">
      <div className="between">
        <CardTitle>{t("同步设置", "Sync settings")}</CardTitle>
        <Badge variant={auto ? 'success' : 'default'}>{auto ? t("已开启", "On") : t("已暂停", "Paused")}</Badge>
      </div>
      <div className="between">
        {t("自动同步", "Auto-sync")}
        <Switch aria-label={t("自动同步", "Auto-sync")} checked={auto} onCheckedChange={setAuto} />
      </div>
      <div>
        <div className="between">
          {t('带宽上限', 'Bandwidth limit')}<small>{value} MB/s</small>
        </div>
        <Slider label={t("带宽上限", "Bandwidth limit")} value={value} onValueChange={setValue} />
      </div>
      <div className="between">
        <SegmentedControl
          label={t("同步范围", "Sync range")}
          options={ranges}
          value={range}
          onValueChange={setRange}
        />
        <Button
          size="sm"
          onClick={() =>
            toast({
              title: t("已保存同步设置", "Sync settings saved"),
              description: auto ? ranges.find(item => item.value === range)?.label + ' · ' + value + ' MB/s' : t("自动同步已暂停", "Auto-sync paused"),
            })
          }
        >
          {t("保存", "Save")}
        </Button>
      </div>
    </Card>
  )
}
function Team() {
  const { t } = useLanguage()
  const { index, shape, preview } = useFriend()
  const members = [...new Set([index, preview, 1, 3, 6, 8])].slice(0, 4)
  return (
    <Card className="wall-team">
      <CardTitle>{t("设计工作区", "Design workspace")}</CardTitle>
      <Tabs
        label={t("设计工作区", "Design workspace")}
        variant="pill"
        items={[
          {
            value: 'people',
            label: t("成员", "Members"),
            content: (
              <Link className="between wall-friends" to="/friends" aria-label={t("更换 Tomo 角色头像", "Change your Tomo avatar")}>
                <AvatarStack>
                  {members.map((id, i) => (
                    <TomoAvatar
                      key={id}
                      friend={friends[id].id}
                      size={44}
                      alt={t(friends[id].name, friends[id].nameEn)}
                      title={t(friends[id].name, friends[id].nameEn)}
                      shape={i === 0 ? shape : 'circle'}
                    />
                  ))}
                </AvatarStack>
                <span className="wall-count">{members.length} {t('位成员', 'members')}</span>
                <span className="row">{t('更换头像', 'Change avatar')} <ChevronRight size={15} /></span>
              </Link>
            ),
          },
          {
            value: 'files',
            label: t("存储", "Storage"),
            content: (
              <div className="grid gap-3">
                <div className="between">
                  {t('项目资源', 'Project files')} <small>6.4 / 10 GB</small>
                </div>
                <Progress label={t("存储用量", "Storage used")} value={64} />
              </div>
            ),
          },
        ]}
      />
    </Card>
  )
}
function HeroResources() {
  const { t } = useLanguage()
  const { version, downloads, macNotice } = useCliRelease()
  return (
    <nav className="hero-resources" aria-label={t('下载与设计资源', 'Downloads and design resources')}>
      <Popover
        className="hero-downloads"
        title={`Tomo UI CLI · v${version}`}
        trigger={
          <button type="button">
            <Terminal size={16} aria-hidden /> {t('下载 CLI', 'Download CLI')} <ChevronDown size={13} aria-hidden />
          </button>
        }
      >
        {downloads.map(({ href, filename, platform }) => (
          <a key={href} href={href} download={filename}>
            {platform} <Download size={15} aria-hidden />
          </a>
        ))}
        <p>{macNotice}</p>
        <Link to="/docs/cli">
          {t('安装指南与 SHA-256 校验', 'Setup and SHA-256 checksums')} <ArrowRight size={15} aria-hidden />
        </Link>
      </Popover>
      <Link to="/workbench">
        <Monitor size={16} aria-hidden /> {t('桌面端设计', 'Desktop design')}
      </Link>
      <Link to="/docs/mobile">
        <Smartphone size={16} aria-hidden /> {t('移动端设计', 'Mobile design')}
      </Link>
    </nav>
  )
}

function Hero() {
  const { t } = useLanguage()
  const { appearance } = useTomoAppearance()
  const { preview } = useFriend()
  const friend = friends[preview]
  const name = t(friend.name, friend.nameEn)
  // The selected character owns the illustration. Only the designer has a dark-only variant.
  const dark = appearance.mode === 'dark'
  const scene = dark && friend.id === 'designer' ? 'studio' : friend.scene
  return (
    <section className="hero" data-mode={appearance.mode} data-character={friend.id}>
      <svg aria-hidden="true" className="hero-curves" viewBox="0 80 1440 610" fill="none" preserveAspectRatio="none">
        {dark ? (
          <g stroke="var(--hero-line)" strokeWidth="1.4">
            <path d="M586 593C807 474 687 138 1058 153S1269 496 1512 401" opacity=".8" />
            <path d="M821 70 1179 445M655 210 783 577" opacity=".45" strokeDasharray="3 6" />
            <path d="M625 546L818 550M717 141 976 113" opacity=".7" />
            <g fill="var(--site-bg)" stroke="var(--hero-line)" strokeWidth="2">
              <rect x="716" y="543" width="10" height="10" />
              <circle cx="625" cy="546" r="4" /><circle cx="717" cy="141" r="4" />
              <rect x="854" y="121" width="10" height="10" />
            </g>
            <path d="M758 111v20m-10-10h20m573 426v18m-9-9h18" stroke="var(--hero-line)" />
          </g>
        ) : (
          <g stroke="white">
            <path d="M-50 767C403 677 796 704 1554 143" opacity=".34" strokeWidth="70" />
            <path d="M-80 829C380 587 721 978 1520 249" opacity=".48" strokeWidth="1.8" />
            <path d="M664 410C950 55 1457 162 1432 373S1122 708 812 615 556 223 860 176" stroke="var(--hero-line)" opacity=".46" strokeDasharray="6 8" strokeWidth="1.4" />
            <path d="M-40 480C280 905 962 511 1512 140" opacity=".65" strokeWidth="1.6" />
            <g fill="white" stroke="var(--hero-line)" strokeWidth="2">
              <rect x="685" y="376" width="9" height="9" rx="2" transform="rotate(35 690 380)" />
              <circle cx="1403" cy="243" r="5.2" />
            </g>
          </g>
        )}
      </svg>
      <div className="hero-copy">
        {dark && (
          <div className="hero-title" aria-hidden="true">
            Tomo <span>UI<i /><i /><i /><i /></span>
          </div>
        )}
        <h1>{t('一起做一套', 'Build a UI ')}<span>{t('可进化的 UI', 'that evolves')}
          {!dark && <svg aria-hidden="true" viewBox="0 0 350 13" fill="var(--hero-line)"><path d="M0 10Q139 -5 350 6L348 8Q149 5 0 13Z" /></svg>}
        </span></h1>
        <p>{t('用 React 组件和 Blocks 搭建应用，', 'Build apps with React components and blocks.')}<br />{t('导出可编辑的 .tomo 设计稿。', 'Export editable .tomo designs.')}</p>
        <div className="hero-actions">
          <Link className="cta primary" to="/components">
            {t('浏览组件', 'Browse components')} <ArrowRight size={18} />
          </Link>
          <Link className="cta" to="/docs/ai">
            <Bot size={19} aria-hidden />
            {t('接入 Agent', 'Connect agent')}
          </Link>
        </div>
        <HeroResources />
      </div>
      <Link className="hero-art" to="/friends" aria-label={t('预览角色 · ', 'Preview character · ') + name}>
        <TomoIllustration key={scene} scene={scene}
          alt="" width={832} height={832} fetchPriority="high" />
        <span className="hero-tools" aria-hidden="true">
          {[MousePointer2, Hash, PenTool, Type, Square].map((Icon, i) =>
            <span key={i}><Icon fill={i === 0 ? 'currentColor' : 'none'} /></span>
          )}
        </span>
        <span className="hero-cursor" aria-hidden="true">
          <MousePointer2 fill="#ff7617" color="white" size={24} />
          <TomoAvatar key={friend.id} friend={friend.id} size={40} alt="" />
          {name}
        </span>
      </Link>
    </section>
  )
}
export function HomePage() {
  const { t } = useLanguage()
  const { toast } = useToast()
  const stats = [
    [catalogs.components.length, t("基础组件", "Components")],
    [catalogs.blocks.length, t("业务 Blocks", "Blocks")],
    [catalogs.templates.length, t("页面模板", "Templates")],
    [9, t("外观维度", "Theme settings")],
    [1, t("键导出 .tomo", "Click to export .tomo")],
  ]
  return (
    <div className="wrap home">
      <Hero />
      <section aria-label={t("交互组件墙", "Interactive examples")} className="wall">
        <div className="wall-bar between">
          <div className="row wall-heading">
            <h2 className="row live">
              <i />
              {t("实时预览", "Live preview")}
            </h2>
            <SiteUpdate />
          </div>
        </div>
        <div className="bento">
          <div>
            <Team />
            <ApprovalRequest
              requestId="home-chart"
              summary={t("缺失数据留空，悬停可查看当日写入量。", "Leave gaps for missing data. Hover to see daily writes.")}
              onApprove={() => toast({ title: t("已批准请求", "Request approved") })}
              onReject={() => toast({ title: t("已拒绝请求", "Request rejected") })}
              onRequestEdit={(note) => toast({ title: t("已发送修改意见", "Feedback sent"), description: note })}
              onReset={() => toast({ title: t("已撤销审批结果", "Review reset") })}
            />
            <CitationsPanel />
          </div>
          <div>
            <UsageOverview className="wall-usage" />
            <ToolExecution />
          </div>
          <div>
            <div className="stack">
              <Controls />
              <ReasoningPanel defaultOpen />
            </div>
            <AgentRoster onSelectAgent={(a) => toast({ title: a.name, description: a.client })} />
          </div>
        </div>
      </section>
      <div className="stats">
        {stats.map(([value, label]) => (
          <div key={label}>
            <strong>{value}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>
      <div className="contribute">
        <Link to="/contributions" className="text-link">{t("查看贡献看板", "View contributions")}</Link>
        <span aria-hidden="true"> · </span>
        <Link to="/docs/cli" className="text-link">{t("用 CLI 贡献组件和区块 →", "Contribute components and blocks with the CLI →")}</Link>
      </div>
      <section className="channels">
        <h2>{t("更多接入方式", "More ways to use Tomo UI")}</h2>
        <div>
          {channels.map(({ icon: Icon, name, code, text, path }) => (
            <Link key={name} to={path}>
              <Icon size={22} />
              <h3>{name}</h3>
              <code>{code}</code>
              <p>{t(text[0], text[1])}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
