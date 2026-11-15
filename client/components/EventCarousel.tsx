// Side-scrolling row of square event cards for the homepage.
import { Dimensions, FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { FeedEvent, MOCK_FEED_EVENTS } from '../lib/mockFeedEvents'

const PAPER = '#F3F5F1'
const INK = '#14303A'

// Each card is a square, about 62% of the screen wide,
// so the next card peeks in from the right (a hint to swipe).
const CARD_SIZE = Math.round(Dimensions.get('window').width * 0.62)
const GAP = 12
const SIDE_PADDING = 16

type Props = {
  title?: string
  events?: FeedEvent[]
  onPressEvent?: (event: FeedEvent) => void
}

export default function EventCarousel({
  title = 'Happening near you',
  events = MOCK_FEED_EVENTS,
  onPressEvent,
}: Props) {
  return (
    <View style={styles.section}>
      <Text style={styles.heading}>{title}</Text>

      <FlatList
        data={events}
        keyExtractor={(event) => event.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        // Snap so each swipe lands neatly on a card.
        snapToInterval={CARD_SIZE + GAP}
        decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: SIDE_PADDING, gap: GAP }}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => onPressEvent?.(item)}
            style={[styles.card, { backgroundColor: item.color }]}
            accessibilityLabel={`${item.title}, ${item.when}, ${item.where}`}
          >
            <View style={styles.goingTag}>
              <Text style={styles.goingText}>{item.going} going</Text>
            </View>

            <View>
              <Text style={styles.cardTitle} numberOfLines={2}>
                {item.title}
              </Text>
              <Text style={styles.cardDetail}>{item.when}</Text>
              <Text style={styles.cardDetail} numberOfLines={1}>
                {item.where}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  section: { paddingVertical: 12 },
  heading: {
    color: INK,
    fontSize: 20,
    fontWeight: '600',
    paddingHorizontal: SIDE_PADDING,
    marginBottom: 10,
  },
  card: {
    width: CARD_SIZE,
    height: CARD_SIZE, // square
    borderRadius: 4,
    padding: 14,
    justifyContent: 'space-between',
  },
  goingTag: {
    alignSelf: 'flex-start',
    backgroundColor: PAPER,
    borderRadius: 2,
    paddingVertical: 3,
    paddingHorizontal: 7,
  },
  goingText: { color: INK, fontSize: 12, fontWeight: '600' },
  cardTitle: { color: PAPER, fontSize: 22, fontWeight: '700', marginBottom: 6 },
  cardDetail: { color: PAPER, fontSize: 13, opacity: 0.85 },
})