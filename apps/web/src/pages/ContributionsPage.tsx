import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowRight, ArrowUpRight, GitCommitHorizontal, GitMerge, GitPullRequest,
  GitBranch, RefreshCw, UsersRound,
} from 'lucide-react'
import { Avatar, Badge, Button, Card, CardTitle, IconButton, SegmentedControl, StatCard } from '@tomo-design/ui'
import { MetricTrendChart } from '@tomo-design/blocks'
import { catalogs } from '../catalog'
import { TomoIllustration } from '../components/brand'
import { isContributionData, summarize } from '../contributions'
import { useLanguage } from '../locale'
import '../styles/contributions.css'

const repo = 'https://github.com/tomo-design-team/ui'
const snapshot = isContributionData(__TOMO_CONTRIBUTIONS__) ? __TOMO_CONTRIBUTIONS__ : null
type Summary = ReturnType<typeof summarize>

function useActivity() {
  const [data, setData] = useState(snapshot)
  const [version, reload] = useState(0)
  const [pending, setPending] = useState(__TOMO_CONTRIBUTIONS_API__)
  const [synced, setSynced] = useState(false)
  useEffect(() => {
    if (!__TOMO_CONTRIBUTIONS_API__) return
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 12_000)
    let active = true
    async function read() {
      try {
        const response = await fetch('/api/contributions', {
          signal: controller.signal, credentials: 'omit', cache: 'no-store',
        })
        if (!response.ok) throw new Error('Contributions unavailable')
        const next: unknown = await response.json()
        if (!isContributionData(next)) throw new Error('Invalid contributions')
        if (active) {
          setData(next)
          setSynced(true)
        }
      } catch {
        if (active) setSynced(false)
      } finally {
        clearTimeout(timeout)
        if (active) setPending(false)
      }
    }
    void read()
    return () => { active = false; controller.abort(); clearTimeout(timeout) }
  }, [version])
  const source: "loading" | "live" | "snapshot" | "unavailable" = pending ? 'loading' : synced ? 'live' : data ? 'snapshot' : 'unavailable'
  return { data, pending, source, refresh: () => { setPending(true); reload(n => n + 1) } }
}

function Library() {
  const { t } = useLanguage()
  const groups = [
    { key: 'components', label: t('组件', 'Components'), color: 'var(--select)' },
    { key: 'blocks', label: t('区块', 'Blocks'), color: 'var(--series-2)' },
    { key: 'templates', label: t('模板', 'Templates'), color: 'var(--series-3)' },
  ] as const
  const count = groups.reduce((sum, group) => sum + catalogs[group.key].length, 0)
  return (
    <Card className="contrib-library">
      <CardTitle>{t('已收录资源', 'In the library')}</CardTitle>
      <strong>{count}</strong>
      <div className="contrib-distribution" aria-hidden="true">
        {groups.map(g => <span key={g.key} style={{ flex: catalogs[g.key].length, background: g.color }} />)}
      </div>
      {groups.map(g => (
        <Link key={g.key} to={'/' + g.key}>
          <i style={{ background: g.color }} />{g.label}
          <b>{catalogs[g.key].length}</b><ArrowRight size={15} aria-hidden />
        </Link>
      ))}
      <small>{t('当前官网目录总数，独立于时间筛选。', 'Current catalog totals across all dates.')}</small>
    </Card>
  )
}

function Feed({ summary }: { summary: Summary }) {
  const { t, locale } = useLanguage()
  const [filter, select] = useState('all')
  const [limit, setLimit] = useState(6)
  const labels = { merged: t('已合并', 'Merged'), open: t('待合并', 'Open'), closed: t('已关闭', 'Closed') }
  const rows = summary.activity.filter(row => filter === 'all' || filter === ('sha' in row ? 'commits' : 'pulls'))
  const date = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', month: 'short', day: 'numeric' })
  return (
    <Card className="contrib-feed">
      <div className="between wrap-row">
        <CardTitle>{t('最近动态', 'Recent activity')}</CardTitle>
        <div data-feed="">
          <SegmentedControl label={t('动态类型', 'Activity type')} value={filter} options={[
            { value: 'all', label: t('全部', 'All') },
            { value: 'commits', label: t('提交', 'Commits') },
            { value: 'pulls', label: 'PR' },
          ]} onValueChange={value => { select(value); setLimit(6) }} />
        </div>
      </div>
      <div data-activity="">
        {rows.slice(0, limit).map(row => {
          const commit = 'sha' in row
          const id = commit ? 'commit/' + row.sha : 'pull/' + row.number
          const Icon = commit ? GitCommitHorizontal : row.state === 'merged' ? GitMerge : GitPullRequest
          const { kind, slug } = commit ? {} : row
          const key = kind === 'component' || kind === 'block' || kind === 'template' ? `${kind}s` as const : null
          const item = key && catalogs[key].find(entry => entry.slug === slug)
          return (
            <a key={id} href={repo + '/' + id} className="contrib-event">
              <Icon size={18} aria-hidden />
              <div>
                <b>{row.title || (commit ? row.sha.slice(0, 7) : '#' + row.number)}</b>
                <small>
                  {row.author ? '@' + row.author : t('账号未关联', 'Unlinked author')}
                  <span>·</span>
                  {commit ? <code>{row.sha.slice(0, 7)}</code> : <>
                    #{row.number}
                    <Badge variant={row.state === 'merged' ? 'success' : row.state === 'open' ? 'accent' : 'default'}>
                      {labels[row.state]}
                    </Badge>
                    {item?.name ?? slug}
                  </>}
                </small>
              </div>
              <time dateTime={row.date}>{date.format(new Date(row.date))}</time>
            </a>
          )
        })}
        {!rows.length && <p data-empty="">{filter === 'pulls'
          ? t('这段时间还没有新 PR。', 'No PRs opened in this period.')
          : t('这段时间没有匹配的动态。', 'No matching activity in this period.')}</p>}
      </div>
      {limit < rows.length && <Button variant="secondary" onClick={() => setLimit(limit + 10)}>
        {t('显示更多', 'Show more')}
      </Button>}
    </Card>
  )
}

function People({ authors }: Pick<Summary, 'authors'>) {
  const { t } = useLanguage()
  const [all, setAll] = useState(false)
  return (
    <Card className="contrib-people">
      <CardTitle>{t('贡献者', 'Contributors')}</CardTitle>
      {!authors.length && <small>{t('暂无关联的 GitHub 账号。', 'No linked accounts in this period.')}</small>}
      {authors.slice(0, all ? authors.length : 5).map(({ login, commits, pulls }) => (
        <a href={'https://github.com/' + encodeURIComponent(login)} key={login} className="row">
          <Avatar fallback={login.slice(0, 2).toUpperCase()} />
          <div><b>@{login}</b><small>{commits} {t('次提交', commits === 1 ? 'commit' : 'commits')} · {pulls} PR</small></div>
          <ArrowUpRight size={16} aria-hidden />
        </a>
      ))}
      {authors.length > 5 && <Button variant="ghost" onClick={() => setAll(!all)}>
        {all ? t('收起', 'Show less') : t('查看全部', 'View all')}
      </Button>}
    </Card>
  )
}

export default function ContributionsPage() {
  const { locale, t } = useLanguage()
  const [days, setDays] = useState(30)
  const { data, pending, source, refresh } = useActivity()
  const summary = data && summarize(data, days)
  const updated = data && new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC', dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23',
  }).format(new Date(data.updatedAt))
  const messages = {
    loading: t('正在同步 GitHub…', 'Syncing GitHub…'),
    live: t('GitHub 更新于', 'GitHub data as of'),
    snapshot: t('上次成功同步', 'Last successful sync'),
    unavailable: t('暂时无法获取贡献数据', 'Contribution data unavailable'),
  }
  const stats = [
    ['authors', t('贡献者', 'Contributors'), UsersRound, summary?.authors.length],
    ['commits', t('代码提交', 'Commits'), GitCommitHorizontal, summary?.commits],
    ['open', t('待合并 PR', 'Open PRs'), GitPullRequest, summary?.open],
    ['merged', t('已合并 PR', 'Merged PRs'), GitMerge, summary?.merged],
  ] as const
  return (
    <div className="wrap contribution-page">
      <header className="contrib-heading">
        <div>
          <a href={repo}><GitBranch size={16} aria-hidden />tomo-design-team / ui <ArrowUpRight size={14} aria-hidden /></a>
          <h1>{t('贡献看板', 'Contributions')}</h1>
          <p>{t('看看谁在改进 Tomo UI，或者把你在项目里打磨过的组件分享给大家。',
            'See who’s improving Tomo UI and share a component you’ve refined in your own project.')}</p>
        </div>
        <TomoIllustration scene="developer" alt="" width={148} height={148} />
      </header>
      <div className="between wrap-row contrib-controls">
        <div data-range="">
          <SegmentedControl label={t('时间范围', 'Date range')} value={String(days)} onValueChange={n => setDays(Number(n))}
            options={[7, 30, 90].map(n => ({ value: String(n), label: n + t(' 天', ' days') }))} />
        </div>
        <div className="row contrib-sync">
          <span role="status" data-source={source}>
            {messages[source]} {updated && !pending && <time dateTime={data.updatedAt}>{updated} UTC</time>}
          </span>
          {__TOMO_CONTRIBUTIONS_API__ && <IconButton data-refresh="" onClick={refresh} disabled={pending}
            label={t('刷新贡献数据', 'Refresh contributions')} size="sm">
            <RefreshCw size={15} aria-hidden />
          </IconButton>}
        </div>
      </div>
      {source === 'snapshot' && <p className="contrib-note">
        {t('当前显示快照，时间范围以快照日期为准。', 'Showing a saved snapshot. Date ranges end on its capture date.')}
      </p>}
      {data?.truncated && <p role="status" className="contrib-note">
        {t('活动量超出读取上限，以下只统计已获取的记录。', 'Activity exceeded the page limit. Counts cover retrieved records only.')}
      </p>}
      <div className="contrib-stats">
        {stats.map(([key, label, Icon, value]) => (
          <div key={key} data-metric={key}>
            <StatCard label={label} value={value ?? '—'} icon={<Icon size={17} aria-hidden />} loading={!data && pending} />
          </div>
        ))}
      </div>
      <div className="contrib-layout">
        <div>
          {summary && <>
            <MetricTrendChart key={days} points={summary.points} title={t('每日动态', 'Daily activity')} ranges={[]}
              subtitle={t('按 UTC 自然日统计', 'Calendar days in UTC')}
              summaryValue={(_, key) => key === 'commits' ? summary.commits : summary.open + summary.merged + summary.closed}
              metrics={[
                { key: 'commits', label: t('提交', 'Commits'), color: 'var(--select)' },
                { key: 'pulls', label: t('新建 PR', 'New PRs'), color: 'var(--series-2)' },
              ]} />
            <Feed summary={summary} />
          </>}
          {!summary && <Card className="contrib-missing">
            <TomoIllustration scene="search" width={104} alt="" />
            <CardTitle>{messages[source]}</CardTitle>
            <a className="text-link" href={repo + '/commits/main/'}>{t('到 GitHub 查看提交', 'See commits on GitHub')} ↗</a>
          </Card>}
        </div>
        <aside>
          <Library />
          {summary && <People authors={summary.authors} />}
          <Card className="contrib-guide">
            <CardTitle>{t('贡献一个组件', 'Contribute a component')}</CardTitle>
            <p>{t('先查重，再附上通用示例和验证结果。也可以让 Agent 起草 PR。', 'Check the catalog first. Include a reusable example and test results, or ask an agent to draft your PR.')}</p>
            <a href={repo + '/blob/main/CONTRIBUTING.md'} className="text-link">{t('阅读贡献指南', 'Contribution guide')} ↗</a>
            <Link to="/docs/cli" className="text-link">{t('用 CLI 或 Agent 投稿', 'Contribute with the CLI or an agent')} →</Link>
          </Card>
        </aside>
      </div>
      <p className="contrib-method">{t(
        '统计公开 ui 仓库 main 分支的提交，以及在所选时段内向 main 新建的 PR。PR 按当前状态分类，贡献者按关联的 GitHub 账号去重，排除机器人和未关联账号。数据缓存 15 分钟。',
        'Counts include commits on main and PRs opened against main in the selected period, grouped by current status. Contributors are distinct linked GitHub accounts, excluding bots. Data is cached for 15 minutes.',
      )}</p>
    </div>
  )
}
