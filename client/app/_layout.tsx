// Root layout: wraps every screen in the app.
// It loads fonts, keeps the splash screen up while the app starts, and decides which
// screens you can reach depending on whether you're logged in.
import { useEffect } from 'react'
import { Stack, router } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import {
  BricolageGrotesque_400Regular,
  BricolageGrotesque_500Medium,
  BricolageGrotesque_600SemiBold,
  BricolageGrotesque_700Bold,
  useFonts,
} from '@expo-google-fonts/bricolage-grotesque'
import { IntelOneMono_400Regular, IntelOneMono_700Bold } from '@expo-google-fonts/intel-one-mono'
import { Inter_700Bold } from '@expo-google-fonts/inter'
import { AuthProvider, useAuth } from '../context/AuthContext'
import Splash from '../components/Splash'

// Keep the native splash up until the JS copy of it has drawn, so the hand-off is seamless.
SplashScreen.preventAutoHideAsync()

// Decides what to show: the splash while loading, then the right screens for the user.
function RootNavigator() {
  // session is null when logged out; loading is true until we know either way.
  const { session, loading, needsTags } = useAuth()

  // Every font the app uses must be listed here, or text falls back to the system font.
  const [fontsLoaded] = useFonts({
    BricolageGrotesque_400Regular,
    BricolageGrotesque_500Medium,
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
    IntelOneMono_400Regular,
    IntelOneMono_700Bold,
    Inter_700Bold,
  })

  // New account: open the tags popup over the tabs once the app is ready.
  const ready = !loading && fontsLoaded
  useEffect(() => {
    if (ready && session && needsTags) router.push('/tags')
  }, [ready, session, needsTags])

  // Still starting up: show the splash, then hide the native one once ours has drawn.
  if (loading || !fontsLoaded) {
    return <Splash onLayout={() => SplashScreen.hide()} />
  }

  // Ready: each Stack.Protected group is only reachable while its `guard` is true.
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Logged in: the tab screens in app/(tabs), plus Edit profile opened on top of them. */}
      <Stack.Protected guard={!!session}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="tags" options={{ presentation: 'modal', gestureEnabled: false }} />
        <Stack.Screen name="edit-profile" options={{ headerShown: true, title: 'Edit profile', headerBackTitle: 'Back' }} />
      </Stack.Protected>

      {/* Logged out: Sign in, and Create account for new users */}
      <Stack.Protected guard={!session}>
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="create-account" />
      </Stack.Protected>
    </Stack>
  )
}

// AuthProvider must wrap the navigator so useAuth() works on every screen.
export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  )
}
