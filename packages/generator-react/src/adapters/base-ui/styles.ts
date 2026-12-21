import type { LibraryIR } from '@spec-ui/compiler'
import { webStylesheet } from '@spec-ui/generator-shared'

export function stylesheet(library: LibraryIR) {
  return webStylesheet(library, {
    checked: '[data-checked]',
    disabled: '[data-disabled]',
    availableWidth: '--available-width',
  })
}
