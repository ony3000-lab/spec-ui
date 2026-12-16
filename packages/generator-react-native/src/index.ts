import type { Generator } from '@spec-ui/compiler'
import { indexSource } from '@spec-ui/generator-shared'
import { component } from './adapters/zest-ui/index.ts'

export default {
  target: 'react-native',
  generate(library) {
    return {
      'index.ts': indexSource(library),
      'tokens.ts':
        'export const tokens = ' +
        JSON.stringify(
          Object.fromEntries(
            Object.entries(library.theme.tokens).map(([key, t]) => [key, t.value]),
          ),
        ) +
        ' as const',
      ...Object.fromEntries(
        library.components.map((c) => [c.name + '.tsx', component(c, library.icons)]),
      ),
    }
  },
} satisfies Generator
