import GoRide from './goride/goride.tsx'
import { TEMA } from './goride/tema.js'

// Portada de Compa sobre el componente GoRide: la ciudad de papel es una Lima ilustrativa y el
// celular muestra el trabajo diario de los conductores de Lizzo y Lima Bikes. Calles, vehículos,
// conductor y cifras en ruta son de demostración: nunca se usan ubicaciones reales.


const MARCA = { name: 'Compa', href: '#inicio' }

const NAVEGACION = {
  links: [
    { label: 'Cómo funciona', href: '#vista-radar' },
    { label: 'Lizzo+', href: '#vista-lizzo' },
    { label: 'Celular del conductor', href: '#vista-celular' },
    { label: 'Resultados', href: '#vista-resultados' },
  ],
  signIn: { label: 'Ingresar', href: '#entrar' },
  cta: { label: 'Ver la demo', hover: 'Entrar sin cuenta', href: '#demo' },
}

const TEXTOS = {
  headline: 'Cobranza que llega',
  phrases: ['antes del atraso.', 'al ritmo del conductor.', 'con datos del GPS.', 'sin perder al cliente.'],
  phraseEvery: 2.8,
  lede: 'Los conductores de Lizzo y Lima Bikes viven de cada viaje. Compa lee esa actividad para avisar a tiempo quién necesita ayuda y cómo. Pide un viaje en el celular: esta es la ciudad que cuidamos.',
  primary: { label: 'Ver la demo', hover: 'Entrar sin cuenta', href: '#demo' },
  secondary: { label: 'Ingresar al panel', href: '#entrar' },
  stores: [],
  rating: '71.1 %',
  ratingNote: 'de la mora, contactando al 20 % de la cartera',
  stat: { value: '8 de 10', label: 'contactos aciertan' },
  riders: [],
}

const EN_RUTA = {
  cities: [
    { name: 'Lima Centro', rides: 412 },
    { name: 'Callao', rides: 305 },
    { name: 'Miraflores', rides: 268 },
    { name: 'Surco', rides: 290 },
    { name: 'San Isidro', rides: 231 },
  ],
  every: 3.2,
}

const CONDUCTOR = { name: 'Juan Quispe', initials: 'JQ', rating: '4.9', trips: '1,240 viajes', plate: 'ABC-123', pin: '4821' }
const PAGO = { method: 'Yape', note: 'Pagas con Yape al terminar el viaje' }

export default function PortadaCompa() {
  return (
    <>
      <GoRide
        theme={TEMA}
        brand={MARCA}
        nav={NAVEGACION}
        copy={TEXTOS}
        live={EN_RUTA}
        driver={CONDUCTOR}
        payment={PAGO}
        tagline="Cobranza que llega antes del atraso."
      />
    </>
  )
}
