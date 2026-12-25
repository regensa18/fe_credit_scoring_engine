import { create } from 'zustand'

/**
 * FE-016: light or dark. A choice made with the toggle is saved; without one we follow the
 * device setting, also when it changes while the page is open. The inline script in index.html
 * applies the same rule before the first paint, so a dark page never flashes white.
 */
export type Theme = 'light' | 'dark'

const KEY = 'theme'

function read(): Theme | null {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'dark' ? v : null
  } catch {
    return null
  }
}

const media = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null
const system = (): Theme => (media?.matches ? 'dark' : 'light')

function apply(theme: Theme) {
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme // native form controls and scrollbars follow too
}

interface ThemeState {
  theme: Theme
  toggle: () => void
}

export const useTheme = create<ThemeState>()((set, get) => ({
  theme: read() ?? system(),
  toggle: () => {
    const theme: Theme = get().theme === 'dark' ? 'light' : 'dark'
    try {
      localStorage.setItem(KEY, theme)
    } catch {
      // private mode or blocked storage: the choice just lasts until reload
    }
    apply(theme)
    set({ theme })
  },
}))

apply(useTheme.getState().theme)

media?.addEventListener('change', () => {
  if (read()) return // the user's own choice wins over the device
  const theme = system()
  apply(theme)
  useTheme.setState({ theme })
})
