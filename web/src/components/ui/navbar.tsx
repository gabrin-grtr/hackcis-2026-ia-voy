'use client'

import React from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

// Menú móvil de la barra de navegación (shadcn). Adaptado para Compa:
// - cada enlace puede llevar `activo` (se marca con el punto ámbar de la portada);
// - `onNavigate` permite navegar dentro de la app sin recargar; el href queda para el teclado y el lector.
// - se muestra hasta lg, porque la barra completa necesita ese ancho.

type ItemNav = {
  label: string
  href: string
  activo?: boolean
  [extra: string]: unknown
}

type MobileNavProps = {
  nav: {
    name: string
    items: ItemNav[]
  }[]
  onNavigate?: (item: ItemNav) => void
  className?: string
}

export function MobileNav({ nav, onNavigate, className }: MobileNavProps) {
  const Link = 'a'

  const [open, setOpen] = React.useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen} modal={true}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            'extend-touch-target block size-11 touch-manipulation pl-3 items-center justify-start gap-2.5 hover:bg-transparent focus-visible:bg-transparent focus-visible:ring-0 active:bg-transparent lg:hidden',
            className,
          )}
        >
          <div className="relative flex items-center justify-center">
            <div className="relative size-4">
              <span className={cn('bg-foreground absolute left-0 block h-0.5 w-4 transition-all duration-100', open ? 'top-[0.4rem] -rotate-45' : 'top-1')} />
              <span className={cn('bg-foreground absolute left-0 block h-0.5 w-4 transition-all duration-100', open ? 'top-[0.4rem] rotate-45' : 'top-2.5')} />
            </div>
            <span className="sr-only">Abrir el menú</span>
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="bg-background/90 no-scrollbar h-(--radix-popover-content-available-height) w-(--radix-popover-content-available-width) overflow-y-auto rounded-none border-none p-0 shadow-none backdrop-blur duration-100"
        align="start"
        side="bottom"
        alignOffset={-16}
        sideOffset={14}
      >
        <div className="flex flex-col gap-12 overflow-auto px-6 py-6">
          {nav.map((category, index) => (
            <div className="flex flex-col gap-4" key={index}>
              <p className="text-muted-foreground text-sm font-medium">{category.name}</p>
              <div className="flex flex-col gap-3">
                {category.items.map((item, i) => (
                  <Link
                    key={i}
                    href={item.href as string}
                    aria-current={item.activo ? 'page' : undefined}
                    className={cn('flex items-center gap-3 text-2xl font-medium tracking-[-0.02em]', item.activo ? 'text-foreground' : 'text-foreground/70')}
                    onClick={(e) => {
                      if (onNavigate) {
                        e.preventDefault()
                        onNavigate(item)
                      }
                      setOpen(false)
                    }}
                  >
                    {item.activo && <span className="bg-acento size-2 rounded-full" aria-hidden="true" />}
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}
