import { eventName, propName, type LibraryIR } from '@spec-ui/compiler'

export function catalog({ components, theme }: LibraryIR) {
  const files: Record<string, string> = {}
  const cases = components.flatMap((c) => {
    const b = c.behavior
    const callback = eventName(b.emit)
    const fields = Object.entries(c.props).map(
      ([name, p]) =>
        `| ${name} | ${p.values?.join(' / ') ?? p.type} | ${p.required ? '필수' : (JSON.stringify(p.default) ?? '선택')} |`,
    )
    files[c.name + '.md'] =
      [
        '# ' + c.name,
        c.description ?? '',
        '## Props',
        [
          '| 이름 | 타입 | 기본값 |',
          '|---|---|---|',
          ...fields,
          `| ${callback} | ${c.events[b.emit].payload === 'void' ? '()' : '(checked: boolean)'} => void | 선택 |`,
        ].join('\n'),
        '## 예제',
        ...c.examples.map((example) => example.name + '\n\n    ' + JSON.stringify(example.props)),
      ].join('\n\n') + '\n'
    return c.examples.map((example) => {
      const props = {
        ...Object.fromEntries(
          Object.entries(c.props)
            .filter(([, p]) => p.default !== undefined)
            .map(([name, p]) => [name, p.default]),
        ),
        ...example.props,
      }
      const read = (ref: string) => props[propName(ref)]
      return {
        component: c.name,
        ...example,
        role: c.accessibility.role,
        label: read(c.accessibility.label),
        callback,
        disabled: !!read(b.disabled),
        ...(b.type === 'toggle'
          ? {
              controlled: read(b.checked) !== undefined,
              checked: read(b.checked) ?? read(b.defaultChecked) ?? false,
            }
          : {}),
      }
    })
  })
  files['contracts.json'] = JSON.stringify(cases, null, 2) + '\n'
  files['tokens.json'] =
    JSON.stringify(
      Object.fromEntries(Object.entries(theme.tokens).map(([key, token]) => [key, token.value])),
      null,
      2,
    ) + '\n'
  return files
}
