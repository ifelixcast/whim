// Home tab: the place to find something to do and people to do it with.
// A slim teal header (logo, ticker tape) stays at the top, and the page scrolls normally through
// four sections. A small tab on the left edge opens the section dial (components/home/SectionDial.tsx),
// which pops out over a dark tint; spin it or tap a section to jump around:
//   1. Stories   – greeting + Whim highlights (stories from squads that met on Whim)
//   2. Now       – live whims from Supabase (with Join) and squads forming nearby
//   3. Big plans – the Eventbrite events
//   4. Spin      – Whim roulette, then a nudge to start your own whim
// Highlights, squads and the ticker are demo data from client/lib/mockHomeData.ts.
import * as Haptics from 'expo-haptics'
import { router, useFocusEffect } from 'expo-router'
import { ComponentRef, useCallback, useEffect, useRef, useState } from 'react'
import {
  Alert,
  Animated,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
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
import SectionDial, { DialHandle, DialStop, STEP_DEGREES } from '../../components/home/SectionDial'
import SpotlightCarousel from '../../components/home/SpotlightCarousel'
import StartWhimBanner from '../../components/home/StartWhimBanner'
import StoriesRow from '../../components/home/StoriesRow'
import Toast, { ToastMessage } from '../../components/home/Toast'
import WhimRoulette from '../../components/home/WhimRoulette'
import { useAuth } from '../../context/AuthContext'
import { fetchFeaturedEvents } from '../../lib/eventbrite'
import { FeedEvent, MOCK_FEED_EVENTS } from '../../lib/mockFeedEvents'
import { HIGHLIGHTS, SQUADS } from '../../lib/mockHomeData'
import { supabase } from '../../lib/supabase'
import { homeColors } from '../../lib/theme'

const STOPS = ['Stories', 'Now', 'Big plans', 'Spin']
const TAB_BAR_SPACE = 74 + 16 // the floating tab bar and its gap from the bottom edge

// Turns a scroll position into a dial position (0 = first stop, 1 = second...), and back.
function indexForY(y: number, stops: number[]) {
  if (y <= stops[0]) return 0
  for (let i = 0; i < stops.length - 1; i++) {
    if (y <= stops[i + 1]) return i + (y - stops[i]) / (stops[i + 1] - stops[i])
  }
  return stops.length - 1
}
function yForIndex(index: number, stops: number[]) {
  const i = Math.min(Math.floor(index), stops.length - 1)
  if (i >= stops.length - 1) return stops[stops.length - 1]
  return stops[i] + (index - i) * (stops[i + 1] - stops[i])
}

export default function Home() {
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

  // ---- Dial ----
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null)
  const [scrollY] = useState(() => new Animated.Value(0))
  // Where each stop's section starts, the height of the last one, and the visible height.
  const [offsets, setOffsets] = useState<number[]>(STOPS.map(() => 0))
  const [lastHeight, setLastHeight] = useState(0)
  const [viewHeight, setViewHeight] = useState(0)
  const [active, setActive] = useState(0)
  const [dialOpen, setDialOpen] = useState(false)
  const lastY = useRef(0)
  const activeRef = useRef(0)
  const dragStart = useRef(0)

  // Room at the bottom so the last stop can scroll all the way up to the top.
  const bottomPad = Math.max(TAB_BAR_SPACE + insets.bottom + 32, viewHeight - lastHeight)
  const measured = offsets.every((y, i) => i === 0 || y > offsets[i - 1])
  const rotation = measured
    ? scrollY.interpolate({
        inputRange: offsets,
        outputRange: offsets.map((_, i) => `${-i * STEP_DEGREES}deg`),
        extrapolate: 'clamp',
      })
    : '0deg'

  function onSectionLayout(index: number) {
    return (e: LayoutChangeEvent) => {
      const { y, height } = e.nativeEvent.layout
      setOffsets((prev) => (prev[index] === y ? prev : prev.map((old, i) => (i === index ? y : old))))
      if (index === STOPS.length - 1) setLastHeight(height)
    }
  }

  // Keep track of the section you're in; while the dial is out, tick the phone as each one clicks past.
  function onScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const y = e.nativeEvent.contentOffset.y
    scrollY.setValue(y) // turns the dial
    lastY.current = y
    if (!measured) return
    const next = Math.round(indexForY(y, offsets))
    if (next !== activeRef.current) {
      activeRef.current = next
      setActive(next)
      if (dialOpen) Haptics.selectionAsync()
    }
  }

  function jumpTo(index: number) {
    scrollRef.current?.scrollTo({ y: offsets[index], animated: true })
  }

  function dragStarted() {
    dragStart.current = measured ? indexForY(lastY.current, offsets) : 0
  }
  function dragged(steps: number) {
    if (!measured) return
    const index = Math.min(Math.max(dragStart.current + steps, 0), STOPS.length - 1)
    scrollRef.current?.scrollTo({ y: yForIndex(index, offsets), animated: false })
  }
  function dragEnded(steps: number) {
    if (!measured) return
    jumpTo(Math.round(Math.min(Math.max(dragStart.current + steps, 0), STOPS.length - 1)))
  }

  // ---- Data ----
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
    // with the host's name and the join list (for counting spots).
    // TODO: filter by distance once events have lat/lng (radius feature).
    const { data, error } = await supabase
      .from('events')
      .select('*, profiles(name, username), event_buddies(status)')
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

  const stop = (i: number) => ({ number: i + 1, label: STOPS[i] })
  const dialStops: DialStop[] = [
    { label: STOPS[0], detail: `${HIGHLIGHTS.length} highlights` },
    { label: STOPS[1], detail: `${whims.length + SQUADS.length} plans` },
    { label: STOPS[2], detail: `${featured.length} events` },
    { label: STOPS[3], detail: 'feeling lucky?' },
  ]

  return (
    <View style={styles.screen}>
      <HomeHeader name={me?.name ?? null} avatarUrl={me?.avatar_url ?? null} onAvatarPress={() => router.navigate('/profile')} />

      <View style={styles.body}>
        <ScrollView
          ref={scrollRef}
          style={styles.content}
          contentContainerStyle={{ paddingBottom: bottomPad }}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={onScroll}
          onLayout={(e) => setViewHeight(e.nativeEvent.layout.height)}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={homeColors.teal} />}
        >
          <View onLayout={onSectionLayout(0)}>
            <HomeIntro name={me?.name ?? null} />
            <StoriesRow stop={stop(0)} />
          </View>
          <View onLayout={onSectionLayout(1)}>
            <NowSection
              stop={stop(1)}
              whims={whims}
              myStatus={myStatus}
              userId={userId}
              now={now}
              onJoin={join}
              onToast={showToast}
            />
          </View>
          <View onLayout={onSectionLayout(2)}>
            <SpotlightCarousel
              width={width}
              stop={stop(2)}
              events={featured}
              loading={featuredLoading}
              onToast={showToast}
            />
          </View>
          <View onLayout={onSectionLayout(3)}>
            <WhimRoulette stop={stop(3)} events={featured} onToast={showToast} />
            <StartWhimBanner />
          </View>
        </ScrollView>

        {/* The tab that opens the dial. */}
        <View style={styles.handle} pointerEvents="box-none">
          <DialHandle active={active} onOpen={() => setDialOpen(true)} />
        </View>
      </View>

      {dialOpen ? (
        <SectionDial
          stops={dialStops}
          rotation={rotation}
          active={active}
          onClose={() => setDialOpen(false)}
          onJump={jumpTo}
          onDragStart={dragStarted}
          onDrag={dragged}
          onDragEnd={dragEnded}
        />
      ) : null}

      <Toast toast={toast} />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: homeColors.page },
  body: { flex: 1 },
  content: { flex: 1 },
  handle: { position: 'absolute', left: 0, top: '42%' },
})
