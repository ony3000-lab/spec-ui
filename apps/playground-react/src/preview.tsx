import { useRef, useState } from 'react'
import { HoverCard, type HoverCardProps } from '@spec-ui/react'
import contracts from '../../../generated/contracts.json'

const examples = contracts.filter(
  (c) => c.behavior === 'preview' && c.platforms.includes('web'),
) as { name: string; props: HoverCardProps }[]
const sample = examples[0].props

function Profile() {
  return (
    <div className="profile-card">
      <div className="identity">
        <span aria-hidden="true" className="avatar">
          홍
        </span>
        <div>
          <strong>{sample.label}</strong>
          <small>{sample.children}</small>
        </div>
      </div>
      <p>팀에서 함께 쓰는 디자인 시스템을 만들고 있습니다.</p>
    </div>
  )
}
export function Choices<T extends string>({
  label,
  items,
  value,
  onChange,
}: {
  label: string
  items: readonly T[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="options">
      <strong>{label}</strong>
      {items.map((item) => (
        <button key={item} aria-pressed={item === value} onClick={() => onChange(item)}>
          {item}
        </button>
      ))}
    </div>
  )
}

export function PreviewDemo() {
  const [mode, change] = useState<'기본' | '제어형'>('기본')
  const [side, place] = useState<NonNullable<HoverCardProps['side']>>('bottom')
  const [align, alignTo] = useState<NonNullable<HoverCardProps['align']>>('center')
  const [open, setOpen] = useState(false)
  const openAtPointerDown = useRef(false)
  const openAtSpaceDown = useRef<boolean | null>(null)
  const [calls, count] = useState(0)
  const controlled = mode === '제어형'
  function onChange(value: boolean) {
    setOpen(value)
    count((n) => n + 1)
  }
  return (
    <article className="gallery preview-demo" id="preview">
      <div className="tools">
        <h2>HoverCard</h2>
        <Choices
          label="방식"
          items={['기본', '제어형'] as const}
          value={mode}
          onChange={(m) => {
            change(m)
            setOpen(false)
            count(0)
          }}
        />
        <Choices
          label="위치"
          items={['top', 'right', 'bottom', 'left'] as const}
          value={side}
          onChange={place}
        />
        <Choices
          label="정렬"
          items={['start', 'center', 'end'] as const}
          value={align}
          onChange={alignTo}
        />
      </div>
      <div className="stage">
        <div className="byline">
          <span className="avatar" aria-hidden="true">
            홍
          </span>
          <div>
            <small>디자인 시스템 기여자</small>
            <HoverCard
              key={mode}
              href={sample.href}
              label={sample.label}
              side={side}
              align={align}
              open={controlled ? open : undefined}
              onOpenChange={onChange}
            >
              <Profile />
            </HoverCard>
          </div>
        </div>
      </div>
      <div className="inspect">
        <small>이름에 마우스를 올리거나 Tab으로 포커스하세요.</small>
        <div className="setting">
          {controlled && (
            <button
              className="reset"
              onPointerDownCapture={() => {
                // Base UI can dismiss the card as an outside press before click.
                openAtPointerDown.current = open
              }}
              onKeyDown={(event) => {
                // Hover dismissal may finish while Space is held or repeating.
                if (event.key === ' ' && !event.repeat) openAtSpaceDown.current = open
              }}
              onBlur={() => {
                openAtSpaceDown.current = null
              }}
              onClick={(event) => {
                const wasOpen =
                  event.detail === 0 ? (openAtSpaceDown.current ?? open) : openAtPointerDown.current
                openAtSpaceDown.current = null
                setOpen(!wasOpen)
              }}
            >
              {open ? '닫기' : '열기'}
            </button>
          )}
          <small aria-live="polite">
            {open ? '열림' : '닫힘'} · onOpenChange {calls}회
          </small>
        </div>
      </div>
      <details>
        <summary>사용 코드</summary>
        <pre className="snippet">{`<HoverCard label="${sample.label}" href="${sample.href}"\n  side="${side}" align="${align}"${controlled ? ' open={open}' : ''} onOpenChange={setOpen}>\n  <strong>${sample.label}</strong>\n  <p>${sample.children}</p>\n</HoverCard>`}</pre>
      </details>
      <section id="profile" tabIndex={-1}>
        <Profile />
        <a href="#preview">예제로 돌아가기</a>
      </section>
    </article>
  )
}
