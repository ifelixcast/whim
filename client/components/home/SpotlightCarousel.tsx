// "Big plans this week": large swipeable cards for the Eventbrite events, each showing the
// people looking for someone to go with. Tap a card to open the event page; "Find my crew"
// adds you to the people going together.
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import * as WebBrowser from 'expo-web-browser'
import { useState } from 'react'
import {
  ActivityIndicator,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { FeedEvent } from '../../lib/mockFeedEvents'
import { crewFor } from '../../lib/mockHomeData'
import { homeColors, homeFonts } from '../../lib/theme'
import AvatarStack from './AvatarStack'
import InkButton from './InkButton'
import SectionHeader, { HOME_PAD } from './SectionHeader'

const GAP = 14
const SIDE = HOME_PAD
const LOOKING = [5, 3, 7, 4, 6, 2] // demo: how many people want a crew for each event

type Props = {
  width: number // of the screen
  stop?: { number: number; label: string }
  events: FeedEvent[]
  loading: boolean
  onToast: (message: string) => void
}

// Opens an event's page in a sheet over the app.
export function openEventPage(event: FeedEvent) {
  if (!event.url) return
  WebBrowser.openBrowserAsync(event.url, {
    presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
  })
}

// 1 -> "01"
const two = (n: number) => String(n).padStart(2, '0')

export default function SpotlightCarousel({ width, stop, events, loading, onToast }: Props) {
  const cardWidth = width - SIDE * 2 - 18
  const [page, setPage] = useState(0)
  // Events you've asked to find a crew for.
  const [crewing, setCrewing] = useState<Set<string>>(new Set())

  function onScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const next = Math.round(e.nativeEvent.contentOffset.x / (cardWidth + GAP))
    if (next !== page) setPage(next)
  }

  function toggleCrew(event: FeedEvent, others: number) {
    const isIn = crewing.has(event.id)
    setCrewing((prev) => {
      const next = new Set(prev)
      if (isIn) next.delete(event.id)
      else next.add(event.id)
      return next
    })
    if (!isIn) onToast(`You’re in. We’ll put you in a group chat with the ${others} others going.`)
  }

  return (
    <View style={styles.section}>
      <SectionHeader title="Big plans this week" subtitle="Real events nearby. Find someone to go with." stop={stop} />

      {loading && events.length === 0 ? (
        <View style={[styles.card, styles.loading, { width: cardWidth, marginLeft: SIDE }]}>
          <ActivityIndicator color={homeColors.butter} />
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={cardWidth + GAP}
          decelerationRate="fast"
          contentContainerStyle={{ paddingHorizontal: SIDE, gap: GAP }}
          onScroll={onScroll}
          scrollEventThrottle={32}
        >
          {events.map((event, index) => {
            const isIn = crewing.has(event.id)
            const others = LOOKING[index % LOOKING.length]
            const crew = crewFor(index * 3, others)
            return (
              <Pressable
                key={event.id}
                onPress={() => openEventPage(event)}
                style={({ pressed }) => [styles.card, { width: cardWidth, backgroundColor: event.color }, pressed && styles.pressed]}
                accessibilityRole="link"
                accessibilityLabel={`${event.title}, ${event.when}. Opens event page.`}
              >
                {event.imageUrl ? (
                  <Image source={{ uri: event.imageUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
                ) : null}
                {/* Darkens the bottom of the photo so the text stays readable. */}
                <LinearGradient
                  colors={['rgba(14,46,43,0)', 'rgba(14,46,43,0.55)', 'rgba(14,46,43,0.94)']}
                  locations={[0.15, 0.5, 1]}
                  style={StyleSheet.absoluteFill}
                />

                <View style={styles.topRow}>
                  <View style={styles.sticker}>
                    <Text style={styles.stickerText}>{others + (isIn ? 1 : 0)} WANT A CREW</Text>
                  </View>
                </View>

                <View>
                  <Text style={styles.when}>{event.when.toUpperCase()}</Text>
                  <Text style={styles.title} numberOfLines={2}>
                    {event.title}
                  </Text>
                  <View style={styles.whereRow}>
                    <Image
                      source={require('../../assets/images/icons/pin.svg')}
                      tintColor="rgba(255,255,255,0.85)"
                      style={styles.pin}
                    />
                    <Text style={styles.where} numberOfLines={1}>
                      {event.where}
                    </Text>
                  </View>

                  <View style={styles.footer}>
                    <View style={styles.crewRow}>
                      <AvatarStack people={crew} size={28} max={3} ring={homeColors.ink} />
                      <Text style={styles.crewText} numberOfLines={2}>
                        {isIn ? 'You' : crew[0].name} and {isIn ? others : others - 1} others{'\n'}want to go
                      </Text>
                    </View>
                    <InkButton
                      label={isIn ? 'You’re in' : 'Find my crew'}
                      variant={isIn ? 'done' : 'secondary'}
                      size="sm"
                      onPress={() => toggleCrew(event, others)}
                      accessibilityLabel={isIn ? `Leave the crew for ${event.title}` : `Find a crew for ${event.title}`}
                    />
                  </View>
                </View>
              </Pressable>
            )
          })}
        </ScrollView>
      )}

      {/* "01 / 06" page counter. */}
      {events.length > 1 ? (
        <Text style={styles.counter}>
          {two(Math.min(page + 1, events.length))} / {two(events.length)}
        </Text>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  section: { paddingTop: 40 },
  card: {
    height: 350,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: homeColors.ink,
    overflow: 'hidden',
    padding: 16,
    justifyContent: 'space-between',
  },
  loading: { backgroundColor: homeColors.deepTeal, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.92 },
  topRow: { flexDirection: 'row' },
  sticker: {
    backgroundColor: homeColors.butter,
    borderWidth: 1.5,
    borderColor: homeColors.ink,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    transform: [{ rotate: '-2deg' }],
  },
  stickerText: { color: homeColors.ink, fontFamily: homeFonts.label, fontSize: 11, letterSpacing: 0.6 },
  when: { color: homeColors.butter, fontFamily: homeFonts.label, fontSize: 11, letterSpacing: 0.6 },
  title: {
    color: '#FFFFFF',
    fontFamily: homeFonts.display,
    fontSize: 27,
    lineHeight: 32,
    marginTop: 6,
  },
  whereRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  pin: { width: 13, height: 13 },
  where: { flexShrink: 1, color: 'rgba(255,255,255,0.88)', fontFamily: homeFonts.medium, fontSize: 13 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
    gap: 10,
  },
  crewRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  crewText: { color: '#FFFFFF', fontFamily: homeFonts.semiBold, fontSize: 12, lineHeight: 15, flexShrink: 1 },
  counter: {
    alignSelf: 'flex-end',
    marginRight: SIDE,
    marginTop: 10,
    color: homeColors.muted,
    fontFamily: homeFonts.display,
    fontSize: 14,
  },
})
