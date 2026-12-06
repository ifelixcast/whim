// Light or dark Home colors, following the dark mode button (context/DarkModeContext.tsx).
// themed() turns a styles function into a hook, so each component builds its styles once per mode:
//   const useStyles = themed((c) => StyleSheet.create({ card: { backgroundColor: c.paper } }))
//   const { styles, c, dark } = useStyles()
import { useDarkMode } from '../../context/DarkModeContext'
import { HomeColors, homeColors, homeDarkColors } from '../../lib/theme'

export function useHomeColors() {
  const { dark } = useDarkMode()
  return { c: dark ? homeDarkColors : homeColors, dark }
}

export function themed<T>(make: (c: HomeColors) => T) {
  const light = make(homeColors)
  const dark = make(homeDarkColors)
  return function useStyles() {
    const mode = useDarkMode()
    return mode.dark
      ? { styles: dark, c: homeDarkColors, dark: true }
      : { styles: light, c: homeColors, dark: false }
  }
}
