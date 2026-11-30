import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

// Utilidad estándar de shadcn: une clases y resuelve conflictos de Tailwind (w-full gana a w-32).
export function cn(...entradas) {
  return twMerge(clsx(entradas))
}
