import { useState } from 'react'
import {
  Button,
  Card,
  CardTitle,
  CodeBlock,
  Input,
  SegmentedControl,
  Switch,
  TomoProvider,
  useTomoAppearance,
  useToast,
} from '@tomo-design/ui'
import { ApprovalRequest } from '@tomo-design/blocks'
import {
  buildCapeTokenCollection,
  generateThemeCss,
  LOOK_PRESETS,
  resolveAppearanceVars,
  type LookPreset,
} from '@tomo-design/tokens'
import { Download } from 'lucide-react'
import { useLanguage } from '../locale'
import { download } from '../components/design'
import { Intro } from '../components/Catalog'

function Example({ look }: { look: LookPreset }) {
  const { t } = useLanguage()
  const { appearance } = useTomoAppearance(),
    { toast } = useToast()
  const config = { ...appearance, look },
    resolved = resolveAppearanceVars(config)
  const [name, setName] = useState('Design Studio')
  return (
    <TomoProvider
      appearance={config}
      className="lab-stage"
      style={{ backgroundImage: resolved.skyCss || 'none' }}
    >
      <div className="look-label">{look}</div>
      <Card>
        <CardTitle>{t('工作区设置', 'Workspace settings')}</CardTitle>
        <Input value={name} aria-label={t('工作区名称', 'Workspace name')} onChange={(e) => setName(e.target.value)} />
        <div className="between">
          {t('同步到云端', 'Sync to cloud')}
          <Switch aria-label={t('同步到云端', 'Sync to cloud')} defaultChecked />
        </div>
        <Button disabled={!name.trim()} onClick={() => toast({ title: t('已保存 ', 'Saved ') + name })}>
          {t('保存设置', 'Save settings')}
        </Button>
      </Card>
      <ApprovalRequest
        onApprove={() => toast({ title: t('已批准', 'Approved') })}
        onReject={() => toast({ title: t('已拒绝', 'Rejected') })}
        onRequestEdit={(note) => toast({ title: t('已发送修改意见', 'Changes requested'), description: note })}
        onReset={() => toast({ title: t('已撤销审批', 'Review undone') })}
      />
    </TomoProvider>
  )
}
export function PlaygroundPage() {
  const { t } = useLanguage()
  const [compare, setCompare] = useState('single'),
    { appearance } = useTomoAppearance()
  const looks = compare === 'single' ? [appearance.look] : LOOK_PRESETS.map((l) => l.key)
  return (
    <div className="wrap page lab">
      <Intro title={t('外观实验室', 'Appearance playground')} label="Playground">
        {t(
          '用右下角的调色盘调整全站外观，在这里并排对比同一组组件。',
          'Use the bottom-right palette to change the site appearance and compare the same components side by side.',
        )}
      </Intro>
      <section className="lab-layout stack">
        <SegmentedControl
          className="justify-self-start"
          label={t('预览模式', 'Preview mode')}
          value={compare}
          onValueChange={setCompare}
          options={[
            { value: 'single', label: t('单舞台', 'Single view') },
            { value: 'compare', label: t('三风格并排对照', 'Compare three styles') },
          ]}
        />
        <div className={'lab-grid ' + compare}>
          {looks.map((look) => (
            <Example key={compare === 'single' ? 'single' : look} look={look} />
          ))}
        </div>
        <div className="between wrap-row">
          <h2>{t('主题变量', 'Theme variables')}</h2>
          <Button
            variant="secondary"
            onClick={() =>
              download('tokens.json', JSON.stringify(buildCapeTokenCollection(appearance), null, 2))
            }
          >
            <Download size={15} />
            {t('下载 tokens.json', 'Download tokens.json')}
          </Button>
        </div>
        <CodeBlock language="CSS · :root" code={generateThemeCss(appearance)} />
      </section>
    </div>
  )
}
