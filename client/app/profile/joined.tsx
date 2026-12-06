// Joined: opened from the Joined row on the You tab.
// One card for every activity you're in (not ones you left), most recently joined first:
// the cover photo when there is one, when it is, what it is, who's hosting and where.
import { useCallback, useState } from 'react'
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { useFocusEffect } from 'expo-router'
import { Event } from '../../../shared/types'
import ScreenHeader from '../../components/ScreenHeader'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { avatarColors, fonts, whimColors, youColors } from '../../lib/theme'

type JoinedEvent = Event & {
  profiles: { name: string | null; username: string | null; avatar_url: string | null } | null
}

// "Live · 25 min left", "Starts in 2 hr", or "Ended".
function whenLabel(event: Event, now: number) {
  const starts = new Date(event.starts_at).getTime()
  const ends = new Date(event.expires_at).getTime()
  const minutes = (ms: number) => Math.max(1, Math.round(ms / 60000))
  const span = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ''}`)
  if (now >= ends) return { text: 'Ended', live: false }
  if (now < starts) return { text: `Starts in ${span(minutes(starts - now))}`, live: false }
  return { text: `Live · ${span(minutes(ends - now))} left`, live: true }
}

// Same color for the same person every time (matches Home).
function colorFor(id: string) {
  let sum = 0
  for (const ch of id) sum += ch.charCodeAt(0)
  return avatarColors[sum % avatarColors.length]
}

export default function Joined() {
  const { session } = useAuth()
  const userId = session?.user.id
  const [events, setEvents] = useState<JoinedEvent[] | null>(null)
  const [now, setNow] = useState(() => Date.now())

  const load = useCallback(async () => {
    if (!userId) return
    const { data, error } = await supabase
      .from('event_buddies')
      .select('event_id, events(*, profiles(name, username, avatar_url))')
      .eq('profile_id', userId)
      .eq('status', 'accepted')
      .order('joined_at', { ascending: false })
    if (error) return Alert.alert('Could not load your activities', error.message)
    const rows = (data ?? []) as unknown as { events: JoinedEvent | null }[]
    setEvents(rows.flatMap((row) => (row.events ? [row.events] : [])))
    setNow(Date.now())
  }, [userId])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load])
  )

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader title="Joined" />

        {events === null ? (
          <ActivityIndicator color={youColors.ink} style={styles.loading} />
        ) : events.length === 0 ? (
          <Text style={styles.empty}>You haven&apos;t joined anything yet. Find something on Home.</Text>
        ) : (
          events.map((event) => {
            const photo = event.cover_url ?? (event.backdrop === 'photo' ? event.backdrop_url : null)
            const host = event.profiles?.name || event.profiles?.username || 'Someone'
            const when = whenLabel(event, now)
            return (
              <View key={event.id} style={styles.card}>
                {photo ? <Image source={{ uri: photo }} style={styles.cover} contentFit="cover" transition={200} /> : null}
                <View style={styles.body}>
                  <Text style={[styles.when, when.live && styles.whenLive]}>{when.text.toUpperCase()}</Text>
                  <Text style={styles.title} numberOfLines={2}>
                    {event.title}
                  </Text>
                  {event.description ? (
                    <Text style={styles.description} numberOfLines={2}>
                      {event.description}
                    </Text>
                  ) : null}
                  <View style={styles.hostRow}>
                    <View style={[styles.avatar, { backgroundColor: colorFor(event.profile_id) }]}>
                      {event.profiles?.avatar_url ? (
                        <Image source={{ uri: event.profiles.avatar_url }} style={StyleSheet.absoluteFill} contentFit="cover" />
                      ) : (
                        <Text style={styles.avatarInitial}>{host[0]?.toUpperCase()}</Text>
                      )}
                    </View>
                    <Text style={styles.host} numberOfLines={1}>
                      <Text style={styles.hostName}>{host}</Text> is hosting
                      {event.location_name ? ` · ${event.location_name}` : ''}
                    </Text>
                  </View>
                </View>
              </View>
            )
          })
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: youColors.page },
  content: { paddingHorizontal: 16, paddingBottom: 40, gap: 14 },
  loading: { marginTop: 40 },
  empty: { fontFamily: fonts.interRegular, fontSize: 15, color: youColors.secondary, textAlign: 'center', marginTop: 40 },
  // One activity: cream card with a soft shadow, like the You tab's ID card.
  card: {
    backgroundColor: youColors.cardCream,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: youColors.frostedBorder,
    boxShadow: '0px 8px 18px -10px rgba(30, 50, 30, 0.35)',
  },
  cover: { width: '100%', height: 160 },
  body: { padding: 16, gap: 6 },
  when: { fontFamily: fonts.spaceMonoBold, fontSize: 11, letterSpacing: 1, color: youColors.secondary },
  whenLive: { color: '#1F5C46' },
  title: { fontFamily: fonts.spaceMonoBold, fontSize: 18, lineHeight: 24, color: youColors.ink },
  description: { fontFamily: fonts.interRegular, fontSize: 14, lineHeight: 20, color: youColors.secondary },
  hostRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  avatar: { width: 26, height: 26, borderRadius: 13, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { fontFamily: fonts.interBold, fontSize: 12, color: whimColors.ink },
  host: { flex: 1, fontFamily: fonts.interRegular, fontSize: 13, color: youColors.secondary },
  hostName: { fontFamily: fonts.interSemiBold, color: youColors.ink },
})
