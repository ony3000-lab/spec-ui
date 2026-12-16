import { eventName, propName, tokenValues, type LibraryIR } from '@spec-ui/compiler'

export function catalog({ components, theme, themes, icons }: LibraryIR) {
  const files: Record<string, string> = {}
  const cases = components.flatMap((c) => {
    const b = c.behavior
    const callback = b.type === 'static' ? undefined : eventName(b.emit)
    const fields = Object.entries(c.props).map(
      ([name, p]) =>
        `| ${name} | ${p.values?.join(' / ') ?? p.type} | ${p.required ? '필수' : (JSON.stringify(p.default) ?? '선택')} |`,
    )
    files[c.name + '.md'] =
      [
        '# ' + c.name,
        c.description ?? '',
        '지원 플랫폼 · ' + c.platforms.join(', '),
        '## Props',
        [
          '| 이름 | 타입 | 기본값 |',
          '|---|---|---|',
          ...fields,
          ...(!callback
            ? []
            : [
                `| ${callback} | ${b.type === 'action' ? '()' : '(checked: boolean)'} => void | 선택 |`,
              ]),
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
        platforms: c.platforms,
        behavior: b.type,
        ...example,
        role: c.accessibility.role,
        label: read(c.accessibility.label),
        callback,
        disabled: b.type !== 'static' && !!read(b.disabled),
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
  const values = tokenValues(theme)
  files['tokens.json'] = JSON.stringify(values, null, 2) + '\n'
  files['themes.json'] =
    JSON.stringify({ light: values, dark: themes.dark && tokenValues(themes.dark) }, null, 2) + '\n'
  if (icons.length) {
    const icon = components.find((c) => c.name === 'Icon')!
    files['icons.json'] =
      JSON.stringify(
        {
          sizes: icon.props.size.values,
          colors: icon.props.color.values,
          items: icons.map(({ name, sizes }) => ({ name, sizes: Object.keys(sizes).map(Number) })),
        },
        null,
        2,
      ) + '\n'
    files['Icon.md'] += '\n## 아이콘 목록\n\n' + icons.map((i) => i.name).join(', ') + '\n'
  }
  return files
}
