import React from 'react'
import { ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'

// Botón con relleno que crece desde un punto y texto que se desliza con una flecha.
// Adaptado para Compa: acepta children además de `text`, puede ser un enlace (`href`), muestra el
// mismo efecto con el foco del teclado y oculta el texto duplicado a los lectores de pantalla.

type Comun = {
  text?: React.ReactNode
  children?: React.ReactNode
  className?: string
}

type ComoBoton = Comun & React.ButtonHTMLAttributes< HTMLButtonElement > & { href?: undefined }
type ComoEnlace = Comun & React.AnchorHTMLAttributes< HTMLAnchorElement > & { href: string }
export type InteractiveHoverButtonProps = ComoBoton | ComoEnlace

const BASE =
  'group relative inline-flex w-32 cursor-pointer items-center justify-center overflow-hidden rounded-full border bg-background p-2 text-center font-semibold text-tinta outline-none focus-visible:ring-2 focus-visible:ring-[#85C8FF] disabled:cursor-not-allowed disabled:opacity-50 [@media(pointer:coarse)]:min-h-11'

const MOVIMIENTO = 'transition-all duration-300 motion-reduce:transition-none'

const InteractiveHoverButton = React.forwardRef< HTMLButtonElement | HTMLAnchorElement, InteractiveHoverButtonProps >(
  ({ text = 'Button', children, className, ...props }, ref) => {
    const contenido = children ?? text
    const interior = (
      <>
        <span className={cn('inline-block translate-x-1 pl-4 group-hover:translate-x-12 group-hover:opacity-0 group-focus-visible:translate-x-12 group-focus-visible:opacity-0', MOVIMIENTO)}>
          {contenido}
        </span>
        <span
          aria-hidden="true"
          className={cn(
            'absolute top-0 z-10 flex h-full w-full translate-x-12 items-center justify-center gap-2 text-primary-foreground opacity-0 group-hover:-translate-x-1 group-hover:opacity-100 group-focus-visible:-translate-x-1 group-focus-visible:opacity-100',
            MOVIMIENTO,
          )}
        >
          <span>{contenido}</span>
          <ArrowRight className="size-4 shrink-0" />
        </span>
        <span
          aria-hidden="true"
          className={cn(
            'absolute top-[calc(50%-4px)] left-4 h-2 w-2 scale-[1] rounded-lg bg-primary group-hover:top-[0%] group-hover:left-[0%] group-hover:h-full group-hover:w-full group-hover:scale-[1.8] group-focus-visible:top-[0%] group-focus-visible:left-[0%] group-focus-visible:h-full group-focus-visible:w-full group-focus-visible:scale-[1.8]',
            MOVIMIENTO,
          )}
        />
      </>
    )

    if ('href' in props && props.href !== undefined) {
      return (
        <a ref={ref as React.Ref< HTMLAnchorElement >} className={cn(BASE, className)} {...(props as React.AnchorHTMLAttributes< HTMLAnchorElement >)}>
          {interior}
        </a>
      )
    }
    return (
      <button ref={ref as React.Ref< HTMLButtonElement >} className={cn(BASE, className)} {...(props as React.ButtonHTMLAttributes< HTMLButtonElement >)}>
        {interior}
      </button>
    )
  },
)

InteractiveHoverButton.displayName = 'InteractiveHoverButton'

export { InteractiveHoverButton }
