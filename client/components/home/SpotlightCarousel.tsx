// "Big plans from other apps": square swipeable cards for the Eventbrite events, each showing the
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
import { homeFonts } from '../../lib/theme'
import { themed } from './useHomeTheme'
import AvatarStack from './AvatarStack'
import InkButton from './InkButton'
import SectionHeader, { HOME_PAD, SQUARE } from './SectionHeader'

const GAP = 12
const SIDE = HOME_PAD
const LOOKING = [5, 3, 7, 4, 6, 2] // demo: how many people want a crew for each event

type Props = {
  width: number // of the screen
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

export default function SpotlightCarousel({ width, events, loading, onToast }: Props) {
  const { styles, c } = useStyles()
  const cardWidth = Math.round(width * SQUARE)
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
      <SectionHeader title="Big plans from other apps" />

      {loading && events.length === 0 ? (
        <View style={[styles.card, styles.loading, { width: cardWidth, height: cardWidth, marginLeft: SIDE }]}>
          <ActivityIndicator color={c.brownText} />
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
                style={({ pressed }) => [
                  styles.card,
                  { width: cardWidth, height: cardWidth, backgroundColor: event.color },
                  pressed && styles.pressed,
                ]}
                accessibilityRole="link"
                accessibilityLabel={`${event.title}, ${event.when}. Opens event page.`}
              >
                {event.imageUrl ? (
                  <Image source={{ uri: event.imageUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
                ) : null}
                {/* Darkens the bottom of the photo so the text stays readable. */}
                <LinearGradient
                  colors={['rgba(28,36,32,0)', 'rgba(28,36,32,0.55)', 'rgba(28,36,32,0.92)']}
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
                    <AvatarStack people={crew} size={24} max={2} ring={c.paper} />
                    <InkButton
                      label={isIn ? 'You’re in' : 'Find crew'}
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

const useStyles = themed((c) =>
  StyleSheet.create({
  section: { paddingTop: 10 },
  card: {
    borderRadius: 20,
    overflow: 'hidden',
    padding: 14,
    justifyContent: 'space-between',
  },
  loading: { backgroundColor: c.brown, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.92 },
  topRow: { flexDirection: 'row' },
  // A frosted-looking pill, like the You tab's round buttons.
  sticker: {
    backgroundColor: c.frosted,
    borderWidth: 1,
    borderColor: c.frostedBorder,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  stickerText: { color: c.ink, fontFamily: homeFonts.label, fontSize: 11, letterSpacing: 1 },
  when: { color: c.brownSecondary, fontFamily: homeFonts.label, fontSize: 11, letterSpacing: 1 },
  title: {
    color: '#FFFFFF',
    fontFamily: homeFonts.display,
    fontSize: 17,
    lineHeight: 22,
    marginTop: 4,
  },
  whereRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  pin: { width: 13, height: 13 },
  where: { flexShrink: 1, color: 'rgba(255,255,255,0.88)', fontFamily: homeFonts.medium, fontSize: 13 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
    gap: 10,
  },
  counter: {
    alignSelf: 'flex-end',
    marginRight: SIDE,
    marginTop: 10,
    color: c.muted,
    fontFamily: homeFonts.label,
    fontSize: 12,
    letterSpacing: 1,
  },
})
)
