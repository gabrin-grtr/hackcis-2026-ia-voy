import { motion } from 'motion/react'
import { MarcaCompa } from './goride/goride.tsx'
import { buttonVariants } from '@/components/ui/button'
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@/components/ui/navigation-menu'
import { MobileNav } from '@/components/ui/navbar'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

export const VISTAS = [
  { id: 'radar', nombre: 'Radar' },
  { id: 'casos', nombre: 'Casos' },
  {
    id: 'lizzo',
    nombre: 'Lizzo+',
    menu: [
      { ancla: 'lizzo-niveles', titulo: 'Niveles y beneficios', detalle: 'Go, Top y Vip, con lo que suma Compa' },
      { ancla: 'lizzo-juego', titulo: 'Quién se juega el nivel', detalle: 'Conductores en los que esta cuota decide' },
      { ancla: 'lizzo-calculadora', titulo: 'Calculadora de viabilidad', detalle: 'Costo y retorno del programa' },
      { ancla: 'lizzo-ideas', titulo: 'Ideas con respaldo', detalle: 'Metas, comodines y Puntaje Compa' },
    ],
  },
  { id: 'celular', nombre: 'Celular del conductor' },
  { id: 'prevencion', nombre: 'Prevención' },
  {
    id: 'resultados',
    nombre: 'Resultados',
    menu: [
      { ancla: 'resultados-entregable', titulo: 'Entregable CSV', detalle: 'Predicciones con la plantilla oficial y descarga' },
      { ancla: 'resultados-impacto', titulo: 'Impacto en la operación', detalle: 'Cuánta mora cubre el cupo y con qué precisión' },
      { ancla: 'resultados-hallazgos', titulo: 'Hallazgos', detalle: 'Señales que anticipan la mora y lo que se descartó' },
    ],
  },
]

// Barra del intranet con los componentes de shadcn (NavigationMenu, MobileNav, DropdownMenu y Avatar),
// vestida como la barra flotante de la portada. Cada enlace tiene su href real (#panel/<sección>),
// así funcionan el clic con la rueda, el teclado y el botón atrás.
const hrefDe = (id) => `#panel/${id}`

const ENLACE =
  'relative inline-flex h-9 items-center whitespace-nowrap rounded-lg bg-transparent px-3 text-[15px] font-medium text-tinta/60 transition-colors hover:bg-tinta/5 hover:text-tinta focus:bg-tinta/5 focus:text-tinta data-[active]:text-tinta data-[state=open]:bg-tinta/5 data-[state=open]:text-tinta'

function Punto() {
  return <motion.span layoutId="punto-nav" aria-hidden="true" className="absolute top-1/2 left-0.5 size-1.5 -translate-y-1/2 rounded-full bg-acento" transition={{ type: 'spring', duration: 0.35, bounce: 0.15 }} />
}

export default function BarraNav({ vista, onVista, usuario, semana, gestionados, total, enLinea, origen, onCambiarDatos, onSalir, onPortada }) {
  const iniciales = (usuario === 'invitado' ? 'IN' : usuario.slice(0, 2)).toUpperCase()

  const alClic = (id, ancla) => (e) => {
    // Con Ctrl/Cmd o la rueda se abre en otra pestaña, como cualquier enlace.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return
    e.preventDefault()
    onVista(id, ancla)
  }

  // El menú móvil agrupa las secciones y los atajos de Lizzo+ y Resultados.
  const navMovil = [
    { name: 'Secciones', items: VISTAS.map((v) => ({ label: v.nombre, href: hrefDe(v.id), vista: v.id, activo: vista === v.id })) },
    ...VISTAS.filter((v) => v.menu).map((v) => ({
      name: v.nombre,
      items: v.menu.map((it) => ({ label: it.titulo, href: hrefDe(v.id), vista: v.id, ancla: it.ancla })),
    })),
  ]

  return (
    <header className="sticky top-3 z-40 px-3 text-tinta sm:px-4">
      <div className="barra-nav mx-auto flex h-[62px] max-w-7xl items-center gap-4 rounded-2xl pr-2.5 pl-3 lg:pl-4">
        <div className="flex flex-1 items-center justify-start gap-1 lg:flex-none">
          <MobileNav nav={navMovil} onNavigate={(it) => onVista(it.vista, it.ancla)} />
          <a
            href="#inicio"
            onClick={(e) => { e.preventDefault(); onPortada() }}
            aria-label="Compa, ir a la portada"
            className={cn(buttonVariants({ variant: 'ghost' }), 'h-10 gap-2.5 rounded-xl px-1.5 hover:bg-tinta/5')}
          >
            <MarcaCompa className="size-8" />
            <span className="font-display text-[20px] font-bold text-tinta">Compa</span>
          </a>
        </div>

        <NavigationMenu viewport={false} className="max-lg:hidden" aria-label="Secciones">
          <NavigationMenuList className="space-x-0.5">
            {VISTAS.map((v) => {
              const activo = vista === v.id
              if (!v.menu) {
                return (
                  <NavigationMenuItem key={v.id}>
                    <NavigationMenuLink asChild active={activo}>
                      <a href={hrefDe(v.id)} onClick={alClic(v.id)} aria-current={activo ? 'page' : undefined} className={ENLACE}>
                        {activo && <Punto />}
                        {v.nombre}
                      </a>
                    </NavigationMenuLink>
                  </NavigationMenuItem>
                )
              }
              return (
                <NavigationMenuItem key={v.id} className="relative">
                  <NavigationMenuTrigger data-active={activo ? '' : undefined} className={ENLACE}>
                    {activo && <Punto />}
                    {v.nombre}
                  </NavigationMenuTrigger>
                  <NavigationMenuContent>
                    <ul className="grid w-[23rem] gap-0.5 p-2">
                      {[{ ancla: null, titulo: `Todo ${v.nombre}`, detalle: 'Ver la sección completa' }, ...v.menu].map((it) => (
                        <li key={it.ancla ?? 'todo'}>
                          <NavigationMenuLink asChild>
                            <a href={hrefDe(v.id)} onClick={alClic(v.id, it.ancla)} className="block rounded-lg px-3.5 py-2.5 transition-colors hover:bg-accent focus:bg-accent focus:outline-none">
                              <span className="block text-[15px] font-semibold text-tinta">{it.titulo}</span>
                              <span className="block text-[13px] text-niebla">{it.detalle}</span>
                            </a>
                          </NavigationMenuLink>
                        </li>
                      ))}
                    </ul>
                  </NavigationMenuContent>
                </NavigationMenuItem>
              )
            })}
          </NavigationMenuList>
        </NavigationMenu>

        <div className="flex flex-1 items-center justify-end gap-3">
          <div className="hidden text-right text-xs text-niebla xl:block" aria-label="Avance de la gestión">
            <b className="text-sm text-tinta">{gestionados}</b> de {total} gestionados
            <span className="mt-1 block h-1 w-32 overflow-hidden rounded-full bg-tinta/10">
              <span className="barra block h-full w-full rounded-full bg-acento" style={{ transform: `scaleX(${total ? gestionados / total : 0})` }} />
            </span>
          </div>
          {semana ? <span className="hidden rounded-full border border-tinta/10 bg-white/60 px-3 py-1.5 text-[13px] text-tinta/75 sm:inline">Semana {semana}</span> : null}

          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <button aria-label="Menú de usuario" className="relative rounded-full p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                <Avatar className="size-9">
                  <AvatarFallback className="bg-tinta text-sm font-bold text-white">{iniciales}</AvatarFallback>
                </Avatar>
                <span className={`absolute -right-0.5 -bottom-0.5 size-3 rounded-full ring-2 ring-white ${enLinea ? 'bg-[#3DDC97]' : 'bg-[#FFB547]'}`} title={enLinea ? 'API conectada' : 'Modo demostración'} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={12} className="w-72 rounded-xl border-tinta/10 p-1.5 shadow-[0_24px_60px_rgba(7,15,63,.22)]">
              <DropdownMenuLabel className="px-2.5 py-2 font-normal">
                <span className="block text-[15px] font-semibold text-tinta">{enLinea ? 'Datos conectados' : 'Modo demostración'}</span>
                <span className="block text-[13px] text-niebla">{enLinea ? origen : 'La API no está conectada'}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-tinta/10" />
              {enLinea && (
                <DropdownMenuItem onSelect={onCambiarDatos} className="block rounded-lg px-2.5 py-2">
                  <span className="block text-[15px] font-semibold">Cambiar datos</span>
                  <span className="block text-[13px] text-niebla">Subir otra salida del Bloque 1</span>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={onPortada} className="block rounded-lg px-2.5 py-2">
                <span className="block text-[15px] font-semibold">Ir a la portada</span>
                <span className="block text-[13px] text-niebla">La página principal de Compa</span>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={onSalir} className="block rounded-lg px-2.5 py-2">
                <span className="block text-[15px] font-semibold">Salir</span>
                <span className="block text-[13px] text-niebla">Cerrar sesión y volver a la portada</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
