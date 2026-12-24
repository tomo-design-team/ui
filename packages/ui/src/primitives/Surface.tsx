import type { ComponentProps } from 'react'
import type { SurfaceMaterial } from '@tomo-design/tokens'
import { cn } from '../utils/cn.js'
export type SurfaceProps = ComponentProps<'div'> & { material?: SurfaceMaterial }
export function Surface({ material = 'regular', className, ...props }: SurfaceProps) {
  return (
    <div
      data-name="Surface"
      data-material={material}
      className={cn('tomo-surface-' + material, className)}
      {...props}
    />
  )
}
export function GlassPanel(props: SurfaceProps) {
  return <Surface data-name="Glass Panel" {...props} />
}
export function TomoStage({ children, className, ...props }: ComponentProps<'div'>) {
  return (
    <div data-name="Stage" data-stage="" className={cn('tomo-stage', className)} {...props}>
      <div aria-hidden="true" data-name="Wallpaper" className="tomo-wallpaper" />
      {children}
    </div>
  )
}
