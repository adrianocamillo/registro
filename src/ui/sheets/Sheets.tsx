import { useNavigation } from '@/ui/navigation'

export function Sheets() {
  const sheets = useNavigation((state) => state.sheets)
  const sheet = sheets[sheets.length - 1]
  if (!sheet) return null
  return null
}
