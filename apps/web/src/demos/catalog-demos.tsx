import { useToast } from '@tomo-design/ui'
import {
  AgentRoster,
  ConnectApps,
  UsageOverview,
  TeamSpaces,
  FileBrowser,
  WorkspaceSidebar,
  WorkspaceHeader,
  AppearancePanel,
  CommandPaletteBlock,
  AuthPermissionsCard,
  ApprovalRequest,
  ToolExecution,
  ReasoningPanel,
  CitationsPanel,
  MetricTrendChart,
  CapacityPoolCard,
  ServiceAlertStrip,
  AppShell,
  SplitDetailLayout,
  PageHeaderToolbar,
  RecordSideSheet,
  NotificationsInbox,
  PromptInput,
  MentionPrompt,
  ModelPicker,
  EffortSlider,
  ContextMeter,
  ArtifactPanel,
  ClarifyingQuestion,
  SubagentTree,
  ParallelAttempts,
  AgentThread,
  ChangesetReview,
  AgentTerminal,
  SandboxPreview,
  PlanCard,
  AgentDock,
  LivePill,
  ApprovalsInbox,
  HumanCheckpoint,
  AgentPermissions,
  McpServers,
  TraceWaterfall,
  CommentPins,
  LiveCursors,
  PresenceBar,
  VersionHistory,
  EmptyWorkspace,
  NoResults,
  LoadError,
  AccessDenied,
  LimitReached,
  ApiKeys,
  AuditLog,
  TokenBudget,
  ResponsiveWorkspace,
} from '@tomo-design/blocks'
import { AgentOssWorkspaceTemplate, AiAgentWorkbenchTemplate } from '@tomo-design/templates'
import type { Entry } from '../catalog'
import { useLanguage } from '../locale'

export function BlockDemo({ item }: { item: Entry }) {
  const { t } = useLanguage()
  const { toast } = useToast()
  const notify = (title: string) => toast({ title })
  const demos: Record<string, React.ReactNode> = {
    'agent-roster': <AgentRoster onSelectAgent={(a) => notify(a.name)} />,
    'connect-apps': <ConnectApps />,
    'usage-overview': <UsageOverview />,
    'team-spaces': (
      <TeamSpaces
        onCreateSpace={(name) => notify(t('已创建 ', 'Created ') + name)}
        onOpenSpace={(space) => notify(space.name)}
      />
    ),
    'file-browser': (
      <FileBrowser
        onCopyToAgent={(files) =>
          notify(
            t(
              '已选择 ' + files.length + ' 个文件',
              files.length + (files.length === 1 ? ' file selected' : ' files selected'),
            ),
          )
        }
      />
    ),
    'workspace-sidebar': <WorkspaceSidebar />,
    'workspace-header': <WorkspaceHeader scrolled />,
    'appearance-panel': <AppearancePanel showCssExport />,
    'command-palette-block': <CommandPaletteBlock inline onSelectCommand={notify} />,
    'auth-permissions-card': <AuthPermissionsCard />,
    'approval-request': (
      <ApprovalRequest
        onApprove={() => notify(t('已批准', 'Approved'))}
        onReject={() => notify(t('已拒绝', 'Rejected'))}
        onRequestEdit={(note) => toast({ title: t('已发送修改意见', 'Feedback sent'), description: note })}
        onReset={() => notify(t('已撤销审批', 'Review reset'))}
      />
    ),
    'tool-execution': <ToolExecution />,
    'reasoning-panel': <ReasoningPanel defaultOpen />,
    'citations-panel': <CitationsPanel />,
    'metric-trend-chart': <MetricTrendChart />,
    'capacity-pool-card': (
      <CapacityPoolCard onRefreshAll={() => notify(t('节点状态已刷新', 'Node status refreshed'))} />
    ),
    'service-alert-strip': <ServiceAlertStrip />,
    // Layout & AI Chat (B18–B29)
    'app-shell': <AppShell workspace={t('产品设计', 'Product design')} />,
    'split-detail-layout': <SplitDetailLayout defaultSelectedId="UI-124" />,
    'page-header-toolbar': <PageHeaderToolbar defaultView="看板" />,
    'record-side-sheet': <RecordSideSheet inline defaultOpenId="PR-42" />,
    'notifications-inbox': <NotificationsInbox defaultUnreadOnly />,
    'prompt-input': <PromptInput contextPercent={42} />,
    'mention-prompt': <MentionPrompt defaultValue="/" />,
    'model-picker': <ModelPicker defaultCompare />,
    'effort-slider': <EffortSlider defaultValue="high" />,
    'context-meter': <ContextMeter capacity={128000} />,
    'artifact-panel': <ArtifactPanel defaultMode="差异" />,
    'clarifying-question': <ClarifyingQuestion />,
    // Multi-Agent Ops & Guardrails (B30–B43)
    'subagent-tree': <SubagentTree title={t('协作任务树', 'Agent tasks')} />,
    'parallel-attempts': <ParallelAttempts title={t('对比修复方案', 'Compare fixes')} />,
    'agent-thread': <AgentThread defaultOpen />,
    'changeset-review': <ChangesetReview title={t('审阅补丁', 'Review patch')} />,
    'agent-terminal': <AgentTerminal title={t('命令审批', 'Review command')} />,
    'sandbox-preview': <SandboxPreview title={t('用量页预览', 'Usage preview')} />,
    'plan-card': <PlanCard estimate={t('约 4 分钟', 'About 4 minutes')} />,
    'agent-dock': <AgentDock defaultOpen />,
    'live-pill': <LivePill agent="Codex" target="src/usage.ts" />,
    'approvals-inbox': <ApprovalsInbox title={t('待我审批', 'Pending my approval')} />,
    'human-checkpoint': <HumanCheckpoint seconds={300} />,
    'agent-permissions': <AgentPermissions agent="Claude Code" />,
    'mcp-servers': <McpServers title={t('MCP 服务', 'MCP servers')} />,
    'trace-waterfall': <TraceWaterfall defaultSpanId="build" />,
    // Collaboration, States, Governance & LLM Ops (B44–B55)
    'comment-pins': <CommentPins defaultShowResolved />,
    'live-cursors': <LiveCursors defaultShowSelf />,
    'presence-bar': <PresenceBar />,
    'version-history': <VersionHistory documentName="城市漫游.tomo" />,
    'empty-workspace': <EmptyWorkspace workspaceName={t('个人空间', 'Personal space')} />,
    'no-results': <NoResults query={t('城市漫游 终版', 'City walk final')} />,
    'load-error': <LoadError section={t('版本历史', 'Version history')} />,
    'access-denied': <AccessDenied owner={t('乔安', 'Joan')} />,
    'limit-reached': <LimitReached action={t('生成画板预览', 'Generate frame previews')} />,
    'api-keys': <ApiKeys />,
    'audit-log': <AuditLog />,
    'token-budget': <TokenBudget defaultThreshold={80} />,
    'responsive-workspace': <ResponsiveWorkspace />,
  }
  return demos[item.slug]
}
export function TemplateDemo({ item, mobile }: { item: Entry; mobile: boolean }) {
  const viewport = mobile ? 'mobile' : 'desktop'
  const templates: Record<string, React.ReactNode> = {
    'agent-oss-workspace': <AgentOssWorkspaceTemplate viewport={viewport} />,
    'ai-agent-workbench': <AiAgentWorkbenchTemplate viewport={viewport} />,
  }
  return templates[item.slug]
}
