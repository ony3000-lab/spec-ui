import type { Generator } from '@spec-ui/compiler'
import { indexSource, themeFiles } from '@spec-ui/generator-shared'
import { component, stylesheet } from './adapters/base-ui/index.ts'

export default {
  target: 'react',
  generate(library) {
    return {
      'index.ts': indexSource(library),
      ...themeFiles(library.themes, 'web'),
      'styles.css': stylesheet(library),
      ...Object.fromEntries(
        library.components.map((c) => [c.name + '.tsx', component(c, library.icons)]),
      ),
    }
  },
} satisfies Generator
