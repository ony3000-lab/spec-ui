import { forPlatform, type Generator } from '@spec-ui/compiler'
import { indexSource, themeFiles } from '@spec-ui/generator-shared'
import { component } from './adapters/zest-ui/index.ts'

export default {
  target: 'react-native',
  generate(source) {
    const library = forPlatform(source, 'native')
    return {
      'index.ts': indexSource(library) + "\nexport type {ThemeFonts} from './theme.js'",
      ...themeFiles(library.themes, 'native'),
      ...Object.fromEntries(
        library.components.map((c) => [c.name + '.tsx', component(c, library.icons)]),
      ),
    }
  },
} satisfies Generator
