import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { renderFragmentToCapeFrame } from './audit.js'
import type { CapeFrameRenderOptions, RenderedCapeFrame } from './types.js'

export function renderComponentToCapeFrame(
  element: ReactElement,
  options: CapeFrameRenderOptions,
): RenderedCapeFrame {
  return renderFragmentToCapeFrame(renderToStaticMarkup(element), options)
}
