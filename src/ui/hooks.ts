/* Piccoli hook condivisi. */

import { useEffect, useState } from 'react'
import { today as todayDate } from '@/domain/date'

/** La data di oggi, rivista quando l'app torna in primo piano. */
export function useToday(): string {
  const [date, setDate] = useState(() => todayDate())

  useEffect(() => {
    const check = () => setDate(todayDate())
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    const timer = window.setInterval(check, 60_000)
    return () => {
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
      window.clearInterval(timer)
    }
  }, [])

  return date
}

