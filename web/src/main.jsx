import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import './index.css'
import { FONT_CSS } from './componentes/goride/fuentes.js'

// Inter e Inter Tight, las mismas de la portada, incrustadas para no depender de la red.
const fuentes = document.createElement('style')
fuentes.textContent = FONT_CSS
document.head.appendChild(fuentes)
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </StrictMode>,
)
