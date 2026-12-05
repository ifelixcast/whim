// Dark mode for the Home and Map tabs. Any screen can call useDarkMode() to read it or flip it;
// the choice is saved on the phone so it sticks between launches.
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const STORAGE_KEY = 'whim.darkMode'

type DarkModeValue = { dark: boolean; toggle: () => void }

const DarkModeContext = createContext<DarkModeValue>({ dark: false, toggle: () => {} })

// Wrap the app in this (see client/app/_layout.tsx).
export function DarkModeProvider({ children }: PropsWithChildren) {
  const [dark, setDark] = useState(false)

  // Load the saved choice once.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => setDark(saved === 'dark'))
      .catch(() => {})
  }, [])

  const toggle = useCallback(() => {
    setDark((prev) => {
      const next = !prev
      AsyncStorage.setItem(STORAGE_KEY, next ? 'dark' : 'light').catch(() => {})
      return next
    })
  }, [])

  const value = useMemo(() => ({ dark, toggle }), [dark, toggle])
  return <DarkModeContext.Provider value={value}>{children}</DarkModeContext.Provider>
}

export function useDarkMode() {
  return useContext(DarkModeContext)
}
