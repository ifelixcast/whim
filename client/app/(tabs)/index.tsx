// Home tab: the place to find something to do and people to do it with.
// A green gradient header (logo, dark mode button, your photo), like the top of the You tab, stays at the top, and the page
// scrolls through four sections:
//   1. Stories   – Whim highlights (stories from squads that met on Whim), then the greeting
//   2. Now       – live whims from Supabase (with Join) and squads forming nearby
//   3. Big plans – the Eventbrite events
//   4. Spin      – Whim roulette, then a nudge to start your own whim
// Highlights and squads are demo data from client/lib/mockHomeData.ts.
import { setStatusBarStyle } from 'expo-status-bar'
import { router, useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BuddyStatus } from '../../../shared/types'
import HomeHeader, { HomeIntro } from '../../components/home/HomeHeader'
import { LiveWhim } from '../../components/home/LiveWhimCard'
import NowSection from '../../components/home/NowSection'
import SpotlightCarousel from '../../components/home/SpotlightCarousel'
import StartWhimBanner from '../../components/home/StartWhimBanner'
import StoriesRow from '../../components/home/StoriesRow'
import Toast, { ToastMessage } from '../../components/home/Toast'
import WhimRoulette from '../../components/home/WhimRoulette'
import { useAuth } from '../../context/AuthContext'
import { fetchFeaturedEvents } from '../../lib/eventbrite'
import { FeedEvent, MOCK_FEED_EVENTS } from '../../lib/mockFeedEvents'
import { supabase } from '../../lib/supabase'
import { themed } from '../../components/home/useHomeTheme'

const TAB_BAR_SPACE = 74 + 16 // the floating tab bar and its gap from the bottom edge

export default function Home() {
  const { styles, c, dark } = useStyles()
  const { session } = useAuth()
  const userId = session?.user.id
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()

  // You (for the greeting and photo).
  const [me, setMe] = useState<{ name: string | null; avatar_url: string | null } | null>(null)
  // Live whims from Supabase, and which of them you've joined (event id -> status).
  const [whims, setWhims] = useState<LiveWhim[]>([])
  const [myStatus, setMyStatus] = useState<Map<number, BuddyStatus>>(new Map())
  const [refreshing, setRefreshing] = useState(false)
  // Eventbrite events for Big plans and Spin.
  const [featured, setFeatured] = useState<FeedEvent[]>([])
  const [featuredLoading, setFeaturedLoading] = useState(true)
  // The clock for countdowns, ticking every 30 seconds.
  const [now, setNow] = useState(() => Date.now())
  const [toast, setToast] = useState<ToastMessage | null>(null)

  function showToast(text: string) {
    setToast({ id: Date.now(), text })
  }

  // Your profile, the open whims, and which of them you've joined.
  const load = useCallback(async () => {
    setRefreshing(true)
    setNow(Date.now())

    if (userId) {
      const { data: profile } = await supabase.from('profiles').select('name, avatar_url').eq('id', userId).maybeSingle()
      setMe(profile)
    }

    // Open or full events that haven't expired yet, soonest to expire first,
    // with the host's name and photo, and the join list (for counting spots).
    // TODO: filter by distance once events have lat/lng (radius feature).
    const { data, error } = await supabase
      .from('events')
      .select('*, profiles(name, username, avatar_url), event_buddies(status)')
      .in('status', ['open', 'full'])
      .gt('expires_at', new Date().toISOString())
      .order('expires_at', { ascending: true })
    if (error) Alert.alert('Could not load events', error.message)
    else setWhims((data ?? []) as LiveWhim[])

    if (userId) {
      const { data: mine } = await supabase
        .from('event_buddies')
        .select('event_id, status')
        .eq('profile_id', userId)
        .eq('status', 'accepted')
      setMyStatus(new Map((mine ?? []).map((row) => [row.event_id, row.status])))
    }

    setRefreshing(false)
  }, [userId])

  // Light status bar text over the dark header; back to the system default when you leave.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle(dark ? 'light' : 'dark')
      return () => setStatusBarStyle('auto')
    }, [dark])
  )

  // Reload every time this tab comes into view (e.g. after posting a whim).
  useFocusEffect(
    useCallback(() => {
      load()
    }, [load])
  )

  // Eventbrite events, once; the mock events stand in if nothing comes back.
  useEffect(() => {
    fetchFeaturedEvents()
      .then((loaded) => setFeatured(loaded.length > 0 ? loaded : MOCK_FEED_EVENTS))
      .catch((error) => {
        console.warn('Eventbrite load failed:', error)
        setFeatured(MOCK_FEED_EVENTS)
      })
      .finally(() => setFeaturedLoading(false))
  }, [])

  // Keep countdowns fresh.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])

  // Joins a live whim. The server checks capacity (see join_event in server/supabase/join_events.sql).
  async function join(eventId: number) {
    if (!userId) return
    const { data, error } = await supabase.rpc('join_event', { p_event_id: eventId })
    if (error) return Alert.alert('Could not join', error.message)
    setMyStatus((prev) => new Map(prev).set(eventId, data as BuddyStatus))
    showToast('You’re in. The host can see you’re coming.')
    load() // refresh the spot counts
  }

  return (
    <View style={styles.screen}>
      <HomeHeader name={me?.name ?? null} avatarUrl={me?.avatar_url ?? null} onAvatarPress={() => router.navigate('/profile')} />

      <ScrollView
        style={styles.content}
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + insets.bottom + 32 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={c.green} />}
      >
        <StoriesRow />
        <HomeIntro name={me?.name ?? null} />
        <NowSection whims={whims} myStatus={myStatus} userId={userId} now={now} onJoin={join} onToast={showToast} />
        <SpotlightCarousel width={width} events={featured} loading={featuredLoading} onToast={showToast} />
        <WhimRoulette events={featured} onToast={showToast} />
        <StartWhimBanner />
      </ScrollView>

      <Toast toast={toast} />
    </View>
  )
}

const useStyles = themed((c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.page },
    content: { flex: 1 },
  })
)
