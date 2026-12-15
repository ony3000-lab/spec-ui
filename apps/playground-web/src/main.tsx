import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Button, Switch } from '@spec-ui/react'
import '@spec-ui/react/styles.css'
import { examples, code, type Kind, type Sample } from '../../examples'
import './app.css'

function Preview({ kind, sample }: { kind: Kind; sample: Sample }) {
  const { label, disabled, size, checked, defaultChecked } = sample.props
  const [calls, record] = useState(0)
  const [enabled, change] = useState(checked ?? defaultChecked ?? false)
  const [message, notify] = useState('복사')
  const source = code(kind, sample)
  async function copy() {
    try {
      await navigator.clipboard.writeText(source)
      notify('복사됨')
    } catch {
      notify('코드를 선택해 복사하세요')
    }
    setTimeout(() => notify('복사'), 1800)
  }
  return (
    <>
      <div className="stage">
        {kind === 'Button' ? (
          <Button
            label={label}
            size={size}
            disabled={disabled}
            onPress={() => record((n) => n + 1)}
          />
        ) : (
          <div className="setting">
            <span>{label}</span>
            <Switch
              label={label}
              checked={checked === undefined ? undefined : enabled}
              defaultChecked={defaultChecked}
              disabled={disabled}
              onCheckedChange={(next) => {
                change(next)
                record((n) => n + 1)
              }}
            />
          </div>
        )}
      </div>
      <div className="event" aria-live="polite">
        <span>
          <b aria-hidden="true" /> {kind === 'Button' ? 'onPress()' : `onCheckedChange(${enabled})`}
        </span>
        <strong>{calls}회</strong>
      </div>
      <details>
        <summary>사용 코드</summary>
        <div className="snippet">
          <pre>{source}</pre>
          <button onClick={copy}>{message}</button>
        </div>
      </details>
    </>
  )
}

function Panel({ kind }: { kind: Kind }) {
  const samples = examples(kind)
  const [index, select] = useState(0)
  return (
    <article>
      <h2>{kind}</h2>
      <div role="group" aria-label={kind + ' 예제'} className="options">
        {samples.map(({ name }, i) => (
          <button key={i} aria-pressed={i === index} onClick={() => select(i)}>
            {name}
          </button>
        ))}
      </div>
      <Preview key={index} kind={kind} sample={samples[index]} />
    </article>
  )
}

function App() {
  const [version, reset] = useState(0)
  return (
    <>
      <header>
        <div className="wrap">
          <div className="brand">
            <svg width="31" height="31" viewBox="0 0 32 32" aria-hidden="true">
              <path fill="#007765" d="m16 1 15 8-15 8L1 9zM1 15l15 8 15-8v6l-15 8-15-8z" />
            </svg>
            Spec UI
          </div>
          <code>@spec-ui/react</code>
        </div>
      </header>
      <main className="wrap">
        <div className="intro">
          <div>
            <div className="eyebrow">REACT WEB · BASE UI</div>
            <h1>컴포넌트 플레이그라운드</h1>
          </div>
          <button className="reset" onClick={() => reset((v) => v + 1)}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <path d="M3 3v5h5M3 8a7 7 0 1 1 .2 5" />
            </svg>
            초기화
          </button>
        </div>
        <div key={version} className="grid">
          <Panel kind="Button" />
          <Panel kind="Switch" />
        </div>
        <footer>
          <span>Light theme</span>
          <span>{examples('Button').length + examples('Switch').length} examples</span>
        </footer>
      </main>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
