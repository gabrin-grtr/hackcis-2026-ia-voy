import { motion } from 'motion/react'
import {
  Award,
  BarChart3,
  Calculator,
  Calendar,
  ClipboardList,
  FileSpreadsheet,
  Home,
  Layers,
  Lightbulb,
  LogOut,
  Radar as RadarIcon,
  SearchCheck,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react'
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
  { id: 'radar', nombre: 'Radar', icono: RadarIcon },
  { id: 'casos', nombre: 'Casos', icono: ClipboardList },
  {
    id: 'lizzo',
    nombre: 'Lizzo+',
    icono: Award,
    menu: [
      { ancla: 'lizzo-niveles', titulo: 'Niveles y beneficios', detalle: 'Go, Top y Vip, con lo que suma Compa', icono: Award },
      { ancla: 'lizzo-juego', titulo: 'Quién se juega el nivel', detalle: 'Conductores en los que esta cuota decide', icono: Users },
      { ancla: 'lizzo-calculadora', titulo: 'Simulador de retorno', detalle: 'Ahorro por mora frente a incentivos', icono: Calculator },
      { ancla: 'lizzo-ideas', titulo: 'Ideas con respaldo', detalle: 'Metas, comodines y Puntaje Compa', icono: Lightbulb },
    ],
  },
  { id: 'celular', nombre: 'Celular del conductor', icono: Smartphone },
  { id: 'prevencion', nombre: 'Prevención', icono: ShieldCheck },
  {
    id: 'resultados',
    nombre: 'Resultados',
    icono: BarChart3,
    menu: [
      { ancla: 'resultados-entregable', titulo: 'Entregable CSV', detalle: 'Predicciones con la plantilla oficial y descarga', icono: FileSpreadsheet },
      { ancla: 'resultados-impacto', titulo: 'Impacto en la operación', detalle: 'Cuánta mora cubre el cupo y con qué precisión', icono: TrendingUp },
      { ancla: 'resultados-hallazgos', titulo: 'Hallazgos', detalle: 'Señales que anticipan la mora y lo que se descartó', icono: SearchCheck },
    ],
  },
]

// Barra del intranet con los componentes de shadcn (NavigationMenu, MobileNav, DropdownMenu y Avatar),
// vestida como la barra flotante de la portada. Cada enlace tiene su href real (#panel/<sección>),
// así funcionan el clic con la rueda, el teclado y el botón atrás.
const hrefDe = (id) => `#panel/${id}`

const ENLACE =
  'relative inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl bg-transparent px-3 text-[14px] font-medium text-tinta/65 transition-colors hover:bg-tinta/5 hover:text-tinta focus:bg-tinta/5 focus:text-tinta data-[active]:bg-marca-suave/65 data-[active]:font-semibold data-[active]:text-marca data-[state=open]:bg-tinta/5 data-[state=open]:text-tinta'

function Punto() {
  return <motion.span layoutId="punto-nav" aria-hidden="true" className="absolute -bottom-0.5 left-1/2 h-0.5 w-5 -translate-x-1/2 rounded-full bg-acento" transition={{ type: 'spring', duration: 0.35, bounce: 0.15 }} />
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
              const IconoVista = v.icono
              if (!v.menu) {
                return (
                  <NavigationMenuItem key={v.id}>
                    <NavigationMenuLink asChild active={activo}>
                      <a href={hrefDe(v.id)} onClick={alClic(v.id)} aria-current={activo ? 'page' : undefined} className={ENLACE}>
                        {IconoVista && <IconoVista className="size-3.5 shrink-0 opacity-80" aria-hidden="true" />}
                        <span>{v.nombre}</span>
                        {activo && <Punto />}
                      </a>
                    </NavigationMenuLink>
                  </NavigationMenuItem>
                )
              }
              return (
                <NavigationMenuItem key={v.id} className="relative">
                  <NavigationMenuTrigger data-active={activo ? '' : undefined} className={ENLACE}>
                    {IconoVista && <IconoVista className="size-3.5 shrink-0 opacity-80" aria-hidden="true" />}
                    <span>{v.nombre}</span>
                    {activo && <Punto />}
                  </NavigationMenuTrigger>
                  <NavigationMenuContent className="rounded-2xl border-tinta/10 shadow-[0_24px_60px_rgba(7,15,63,.16)]">
                    <ul className="grid w-[24rem] gap-1 p-2">
                      {[{ ancla: null, titulo: `Todo ${v.nombre}`, detalle: 'Ver la sección completa', icono: Layers }, ...v.menu].map((it) => {
                        const IconoItem = it.icono
                        return (
                          <li key={it.ancla ?? 'todo'}>
                            <NavigationMenuLink asChild>
                              <a
                                href={hrefDe(v.id)}
                                onClick={alClic(v.id, it.ancla)}
                                className="flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-marca-suave/50 focus:bg-marca-suave/50 focus:outline-none"
                              >
                                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-marca-suave text-marca">
                                  {IconoItem && <IconoItem className="size-4" aria-hidden="true" />}
                                </span>
                                <span className="min-w-0">
                                  <span className="block text-[14px] font-semibold text-tinta">{it.titulo}</span>
                                  <span className="block text-[12.5px] leading-snug text-niebla">{it.detalle}</span>
                                </span>
                              </a>
                            </NavigationMenuLink>
                          </li>
                        )
                      })}
                    </ul>
                  </NavigationMenuContent>
                </NavigationMenuItem>
              )
            })}
          </NavigationMenuList>
        </NavigationMenu>

        <div className="flex flex-1 items-center justify-end gap-3">
          <div className="hidden text-right text-xs text-niebla xl:block" aria-label="Avance de la gestión">
            <span className="tabular-nums">
              <b className="text-sm text-tinta">{gestionados}</b> de {total} gestionados
            </span>
            <span className="mt-1 block h-1.5 w-32 overflow-hidden rounded-full bg-tinta/10">
              <span className="barra block h-full w-full rounded-full bg-acento" style={{ transform: `scaleX(${total ? gestionados / total : 0})` }} />
            </span>
          </div>
          {semana ? (
            <span className="hidden items-center gap-1.5 rounded-full border border-tinta/10 bg-white/75 px-3 py-1.5 text-[12.5px] font-medium text-tinta/80 tabular-nums sm:inline-flex">
              <Calendar className="size-3.5 text-marca" aria-hidden="true" />
              {semana}
            </span>
          ) : null}

          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <button aria-label="Menú de usuario" className="relative rounded-full p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                <Avatar className="size-9">
                  <AvatarFallback className="bg-tinta text-sm font-bold text-white">{iniciales}</AvatarFallback>
                </Avatar>
                <span className={`absolute -right-0.5 -bottom-0.5 size-3 rounded-full ring-2 ring-white ${enLinea ? 'bg-[#3DDC97]' : 'bg-[#FFB547]'}`} title={enLinea ? 'API conectada' : 'Modo demostración'} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={12} className="w-80 rounded-2xl border-tinta/10 p-2 shadow-[0_24px_60px_rgba(7,15,63,.22)]">
              <DropdownMenuLabel className="px-2.5 py-2 font-normal">
                <span className="block text-[14px] font-bold text-tinta">Accesos rápidos</span>
                <span className="block text-[12px] text-niebla">
                  {enLinea ? `Conectado · ${origen}` : 'Modo demostración activo'}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-tinta/10" />
              <DropdownMenuItem onSelect={() => onVista('casos')} className="flex items-start gap-2.5 rounded-xl px-2.5 py-2">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-marca" />
                <div>
                  <span className="block text-[14px] font-semibold text-tinta">Casos sugeridos por Compa</span>
                  <span className="block text-[12px] text-niebla">Cola priorizada y guiones por aprobar</span>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onVista('celular')} className="flex items-start gap-2.5 rounded-xl px-2.5 py-2">
                <Smartphone className="mt-0.5 size-4 shrink-0 text-[#067647]" />
                <div>
                  <span className="block text-[14px] font-semibold text-tinta">Probar celular del conductor</span>
                  <span className="block text-[12px] text-niebla">Nota de voz neural y respuesta en vivo</span>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onVista('lizzo', 'lizzo-calculadora')} className="flex items-start gap-2.5 rounded-xl px-2.5 py-2">
                <Calculator className="mt-0.5 size-4 shrink-0 text-[#B54708]" />
                <div>
                  <span className="block text-[14px] font-semibold text-tinta">Simulador de retorno Lizzo+</span>
                  <span className="block text-[12px] text-niebla">Proyectar ahorro frente a incentivos</span>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onVista('resultados', 'resultados-entregable')} className="flex items-start gap-2.5 rounded-xl px-2.5 py-2">
                <FileSpreadsheet className="mt-0.5 size-4 shrink-0 text-marca" />
                <div>
                  <span className="block text-[14px] font-semibold text-tinta">Entregable y hallazgos</span>
                  <span className="block text-[12px] text-niebla">Exportar predicciones oficiales en CSV</span>
                </div>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-tinta/10" />
              <DropdownMenuItem onSelect={onPortada} className="flex items-start gap-2.5 rounded-xl px-2.5 py-2">
                <Home className="mt-0.5 size-4 shrink-0 text-niebla" />
                <div>
                  <span className="block text-[14px] font-semibold text-tinta">Ir a la portada</span>
                  <span className="block text-[12px] text-niebla">Vista principal de presentación</span>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={onSalir} className="flex items-start gap-2.5 rounded-xl px-2.5 py-2">
                <LogOut className="mt-0.5 size-4 shrink-0 text-[#B42318]" />
                <div>
                  <span className="block text-[14px] font-semibold text-[#B42318]">Cerrar sesión</span>
                  <span className="block text-[12px] text-niebla">Volver al inicio</span>
                </div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
