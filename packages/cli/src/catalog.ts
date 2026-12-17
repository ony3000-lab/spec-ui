import { eventName, propName, tokenValues, type LibraryIR } from '@spec-ui/compiler'

export function catalog({ components, theme, themes, typography, icons }: LibraryIR) {
  const files: Record<string, string> = {}
  const cases = components.flatMap((c) => {
    const b = c.behavior
    const callback = 'emit' in b ? eventName(b.emit) : undefined
    const fields = Object.entries(c.props).map(
      ([name, p]) =>
        `| ${name} | ${p.type === 'content' ? 'ReactNode' : (p.values?.join(' / ') ?? p.type)} | ${p.required ? '필수' : (JSON.stringify(p.default) ?? '선택')} |`,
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
                `| ${callback} | ${b.type === 'action' ? '()' : 'open' in b ? '(open: boolean)' : '(checked: boolean)'} => void | 선택 |`,
              ]),
        ].join('\n'),
        ...('open' in b
          ? [
              '## 열림 상태',
              'open으로 제어하거나 defaultOpen으로 초기값을 지정합니다. onOpenChange는 boolean 값만 전달합니다.',
              b.type === 'preview'
                ? '링크 목적지에 같은 정보를 제공하세요. 미리보기 본문에 조작 요소를 넣지 마세요.'
                : 'title은 시트의 접근성 이름입니다. triggerLabel을 생략하면 외부 버튼에서 open을 제어하세요.',
            ]
          : []),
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
        disabled: 'disabled' in b && !!read(b.disabled),
        ...('open' in b
          ? {
              controlled: read(b.open) !== undefined,
              open: read(b.open) ?? read(b.defaultOpen) ?? false,
            }
          : {}),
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
  files['typography.json'] = JSON.stringify(typography, null, 2) + '\n'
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
