// Side-scrolling row of square event cards for the homepage.
// Shows Eventbrite events if available, otherwise mock events.
// Tap a card to open the event page in an in-app sheet. Join button is a placeholder.
import * as WebBrowser from 'expo-web-browser'
import { useEffect, useState } from 'react'
import { Dimensions, FlatList, ImageBackground, Pressable, StyleSheet, Text, View } from 'react-native'
import { fetchFeaturedEvents } from '../lib/eventbrite'
import { FeedEvent, MOCK_FEED_EVENTS } from '../lib/mockFeedEvents'
import { colors } from '../lib/theme'

const CARD_SIZE = Math.round(Dimensions.get('window').width * 0.62)
const GAP = 12
const SIDE_PADDING = 16

type Props = { title?: string }

export default function EventCarousel({ title = 'Happening near you' }: Props) {
  const [events, setEvents] = useState<FeedEvent[]>(MOCK_FEED_EVENTS)

  // Try Eventbrite; keep the mock events if nothing comes back.
  useEffect(() => {
    fetchFeaturedEvents()
      .then((loaded) => {
        if (loaded.length > 0) setEvents(loaded)
      })
      .catch((error) => console.warn('Eventbrite load failed:', error))
  }, [])

  // Tap a card: open the event page as a sheet over the app.
  function openEvent(event: FeedEvent) {
    if (event.url) {
      WebBrowser.openBrowserAsync(event.url, {
        presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
      })
    }
  }

  // Join button: placeholder for now.
  function joinEvent(event: FeedEvent) {
    // TODO: save the join in Supabase once the team decides how outside events are stored.
  }

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>{title}</Text>

      <FlatList
        data={events}
        keyExtractor={(event) => event.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={CARD_SIZE + GAP}
        decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: SIDE_PADDING, gap: GAP }}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => openEvent(item)}
            style={({ pressed }) => [styles.cardWrap, pressed && styles.pressed]}
            accessibilityRole="link"
            accessibilityLabel={`${item.title}, ${item.when}, ${item.where}. Opens event page.`}
          >
            <ImageBackground
              source={item.imageUrl ? { uri: item.imageUrl } : undefined}
              style={[styles.card, { backgroundColor: item.color }]}
              imageStyle={styles.cardImage}
            >
              {item.imageUrl ? <View style={styles.shade} /> : null}

              {/* Top row: going tag (left), Join button (right) */}
              <View style={styles.topRow}>
                {item.going !== undefined ? (
                  <View style={styles.tag}>
                    <Text style={styles.tagText}>{item.going} going</Text>
                  </View>
                ) : (
                  <View />
                )}

                <Pressable
                  onPress={() => joinEvent(item)}
                  style={({ pressed }) => [styles.joinButton, pressed && styles.pressed]}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Join ${item.title}`}
                >
                  <Text style={styles.joinText}>Join</Text>
                </Pressable>
              </View>

              {/* Bottom: title and details */}
              <View>
                <Text style={styles.cardTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                <Text style={styles.cardDetail}>{item.when}</Text>
                <Text style={styles.cardDetail} numberOfLines={1}>
                  {item.where}
                </Text>
              </View>
            </ImageBackground>
          </Pressable>
        )}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  section: { paddingVertical: 12 },
  heading: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '600',
    paddingHorizontal: SIDE_PADDING,
    marginBottom: 10,
  },
  cardWrap: { borderRadius: 4, borderWidth: 1, borderColor: colors.border },
  pressed: { opacity: 0.85 },
  card: {
    width: CARD_SIZE,
    height: CARD_SIZE,
    borderRadius: 4,
    padding: 14,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  cardImage: { borderRadius: 4 },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0, 0, 0, 0.4)' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tag: {
    backgroundColor: colors.surface,
    borderRadius: 2,
    paddingVertical: 3,
    paddingHorizontal: 7,
  },
  tagText: { color: colors.primary, fontSize: 12, fontWeight: '600' },
  joinButton: {
    backgroundColor: colors.primary,
    borderRadius: 3,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  joinText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  cardTitle: { color: '#F3F5F1', fontSize: 22, fontWeight: '700', marginBottom: 6 },
  cardDetail: { color: '#F3F5F1', fontSize: 13, opacity: 0.9 },
})