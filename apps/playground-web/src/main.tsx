import { Choices, PreviewDemo } from './preview'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ThemeProvider,
  useTheme,
  Button,
  Switch,
  Icon,
  IconButton,
  type IconProps,
  type IconName,
  type IconColor,
  type IconSize,
} from '@spec-ui/react'
import '@spec-ui/react/styles.css'
import catalog from '../../../generated/icons.json'
import {
  textSample,
  textWeights,
  examples,
  code,
  iconCode,
  type Kind,
  type Sample,
} from '../../examples'
import '../../web-playground.css'

function Preview({ kind, sample }: { kind: Kind; sample: Sample<IconProps> }) {
  const { label, disabled, size, checked, defaultChecked, startIcon, endIcon } = sample.props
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
            startIcon={startIcon && <Icon {...startIcon.props} />}
            endIcon={endIcon && <Icon {...endIcon.props} />}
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
  const samples = examples<IconProps>(kind)
  const [index, select] = useState(() =>
    Math.max(
      0,
      samples.findIndex((sample) => sample.props.startIcon && sample.props.endIcon),
    ),
  )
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

const items = catalog.items as { name: IconName; sizes: number[] }[]
function Gallery() {
  const [name, select] = useState<IconName>('search')
  const [size, resize] = useState<IconSize>(16)
  const [color, recolor] = useState<IconColor>('primary')
  const [count, press] = useState(0)
  const selected = items.find((item) => item.name === name) ?? items[0]
  const file = selected.name + (selected.sizes.includes(size) ? '.' + size : '') + '.svg'
  return (
    <article className="gallery">
      <div className="tools">
        <h2>Icon</h2>
        <div className="options" role="group" aria-label="아이콘 크기">
          <strong>크기</strong>
          {(catalog.sizes as IconSize[]).map((v) => (
            <button key={v} aria-pressed={size === v} onClick={() => resize(v)}>
              {v}
            </button>
          ))}
        </div>
        <div className="options" role="group" aria-label="아이콘 색상">
          <strong>색상</strong>
          {(catalog.colors as IconColor[]).map((v) => (
            <button key={v} aria-pressed={color === v} onClick={() => recolor(v)}>
              {v}
            </button>
          ))}
        </div>
      </div>
      <div className={'tiles ' + (color === 'inverse' ? 'dark' : '')}>
        {items.map((item) => (
          <button
            key={item.name}
            className="tile"
            aria-pressed={item.name === selected.name}
            onClick={() => select(item.name)}
          >
            <span>
              <Icon name={item.name} size={size} color={color} />
            </span>
            {item.name}
          </button>
        ))}
      </div>
      <div className="inspect">
        <div>
          <code>{iconCode(selected.name, size, color)}</code>
          <small>원본 · {file}</small>
        </div>
        <div className="setting">
          <small aria-live="polite">IconButton · {count}회</small>
          <IconButton
            icon={selected.name}
            label={selected.name + ' 실행'}
            onPress={() => press((n) => n + 1)}
          />
        </div>
      </div>
    </article>
  )
}
function TypographyDemo() {
  const { typography, tokens } = useTheme()
  const names = Object.keys(typography) as (keyof typeof typography)[]
  const [name, select] = useState<keyof typeof typography>('body')
  const style = typography[name]
  return (
    <article className="gallery">
      <div className="tools">
        <h2>Typography</h2>
        <Choices label="용도" items={names} value={name} onChange={select} />
      </div>
      <div className="type-samples">
        {textWeights.map((face) => {
          const fontWeight = tokens[`font.weight.${face}`]
          return (
            <div key={face}>
              <code>
                {fontWeight} · {face}
              </code>
              <span style={{ ...style, fontWeight }}>{textSample}</span>
            </div>
          )
        })}
      </div>
      <div className="inspect" aria-live="polite">
        <code>typography.{name}</code>
        <small>
          크기 {style.fontSize}px · 줄 높이 {style.lineHeight} · 자간 {style.letterSpacing}px
        </small>
      </div>
    </article>
  )
}

function App() {
  const { mode, setMode, resolvedTheme, availableThemes } = useTheme()
  const [version, reset] = useState(0)
  return (
    <div className="page">
      <header>
        <div className="wrap">
          <div className="brand">
            <svg width="31" height="31" viewBox="0 0 32 32" aria-hidden="true">
              <path
                fill="var(--sui-action-primary)"
                d="m16 1 15 8-15 8L1 9zM1 15l15 8 15-8v6l-15 8-15-8z"
              />
            </svg>
            Spec UI
          </div>
          <div className="toolbar">
            <code>@spec-ui/react</code>
            {availableThemes.includes('dark') && (
              <div className="modes options" role="group" aria-label="테마">
                {(['light', 'dark', 'system'] as const).map((choice) => (
                  <button
                    key={choice}
                    aria-pressed={mode === choice}
                    onClick={() => setMode(choice)}
                  >
                    {choice[0].toUpperCase() + choice.slice(1)}
                  </button>
                ))}
              </div>
            )}
          </div>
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
          <PreviewDemo />
          <TypographyDemo />
          <Gallery />
          <Panel kind="Button" />
          <Panel kind="Switch" />
        </div>
        <footer>
          <span>{resolvedTheme === 'light' ? 'Light' : 'Dark'} theme</span>
          <span>{items.length} icons</span>
        </footer>
      </main>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(
  <ThemeProvider>
    <App />
  </ThemeProvider>,
)
