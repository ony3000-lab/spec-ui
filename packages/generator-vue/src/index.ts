import { forPlatform, type LibraryIR, type Output } from '@spec-ui/compiler'
import { tokenSource, webStylesheet } from '@spec-ui/generator-shared'
import { model, theme } from './theme.ts'

export default {
  target: 'vue',
  generate(source: LibraryIR): Output {
    const library = forPlatform(source, 'web')
    return {
      'index.ts': `
        export {ThemeProvider,useTheme,type ThemeProviderProps,type ThemeContextValue} from './theme.js'
        export type {ThemeTokens,ThemeMode,ResolvedTheme,TypographyStyle,ThemeTypography} from './tokens.js'
      `,
      'tokens.ts': tokenSource(library, 'web'),
      'model.ts': model,
      'theme.ts': theme,
      'styles.css': webStylesheet(library, {
        checked: '[data-state="checked"]',
        disabled: '[data-disabled]',
        availableWidth: '--reka-hover-card-content-available-width',
      }),
    }
  },
}
