import { forPlatform, type Generator, type Output } from '@spec-ui/compiler'
import { tokenSource, webStylesheet } from '@spec-ui/generator-shared'
import { preview } from './adapters/reka-ui/preview.ts'
import { control } from './control.ts'
import { icon, iconSlot } from './icon.ts'
import { model, theme } from './theme.ts'

export default {
  target: 'vue',
  generate(source) {
    const library = forPlatform(source, 'web')
    const files: Output = {}
    const exports: string[] = []
    for (const c of library.components) {
      const { name, behavior } = c
      if (behavior.type === 'static') files[name + '.ts'] = icon(c, library.icons)
      else if (behavior.type === 'action' || behavior.type === 'toggle')
        files[name + '.ts'] = control(c)
      else if (behavior.type === 'preview') files[name + '.ts'] = preview(c)
      else throw Error('Unsupported web behavior: ' + behavior.type)
      if (c.parts.some((p) => p.type === 'Slot')) files['icon-slot.ts'] = iconSlot
      exports.push(
        `export {${name},type ${name}Props${name === 'Icon' ? ',type IconName,type IconSize,type IconColor' : ''}} from './${name}.js'`,
      )
    }
    return {
      ...files,
      'index.ts': `
        ${exports.join('\n')}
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
} satisfies Generator
