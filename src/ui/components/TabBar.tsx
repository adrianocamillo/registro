import { TABS, useNavigation, type Tab } from '@/ui/navigation'
import { S } from '@/strings.it'
import { Icon, type IconName } from './Icon'

const ICONS: Record<Tab, IconName> = {
  today: 'today',
  history: 'history',
  stats: 'stats',
  plan: 'plan',
}

const LABELS: Record<Tab, string> = {
  today: S.tabs.today,
  history: S.tabs.history,
  stats: S.tabs.stats,
  plan: S.tabs.plan,
}

export function TabBar() {
  const tab = useNavigation((state) => state.tab)
  const setTab = useNavigation((state) => state.setTab)

  return (
    <nav className="tabbar" aria-label="Sezioni">
      {TABS.map((item) => {
        const active = item === tab
        return (
          <button
            key={item}
            type="button"
            className={`tabbar__item${active ? ' tabbar__item--active' : ''}`}
            onClick={() => setTab(item)}
            aria-current={active ? 'page' : undefined}
          >
            <Icon name={ICONS[item]} size={26} filled={active} strokeWidth={1.6} />
            {LABELS[item]}
          </button>
        )
      })}
    </nav>
  )
}
