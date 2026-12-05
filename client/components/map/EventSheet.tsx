// Half-screen event sheet for the map.
// Three positions: 'half' (half the screen), 'bar' (just the title and Join), 'closed' (off screen).
// Drag the top (handle + header) up or down to move between them, or tap the handle to toggle.
// The Eventbrite event page scrolls inside, below the header. The X closes it.
// The map hides the bottom tab bar while the sheet is open, so the sheet sits right at the bottom.
import { useEffect, useRef, useState } from 'react'
import { Animated, Dimensions, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native'
import { WebView } from 'react-native-webview'
import { FeedEvent } from '../../lib/mockFeedEvents'

export type SheetState = 'half' | 'bar' | 'closed'

const TEAL = '#0F7C7A'
const SHEET_BG = '#FAFBF8'
const INK = '#14303A'
const MUTED = '#4E6670'
const LINE = '#D5DDD9'

export const SHEET_HEIGHT = Math.round(Dimensions.get('window').height * 0.5) // half the screen
const TOP_HEIGHT = 108 // handle + header, the part still visible as a "bar" (room for a 2-line title)

// How far the sheet is pushed down (0 = fully up).
const OFFSET: Record<SheetState, number> = {
  half: 0,
  bar: SHEET_HEIGHT - TOP_HEIGHT,
  closed: SHEET_HEIGHT + 24,
}
const ORDER: SheetState[] = ['half', 'bar', 'closed']

type Props = {
  event: FeedEvent | null
  state: SheetState
  onStateChange: (state: SheetState) => void
}

export default function EventSheet({ event, state, onStateChange }: Props) {
  const y = useRef(new Animated.Value(OFFSET.closed)).current
  // Events you've joined (only remembered while the app is open, for now).
  const [joinedIds, setJoinedIds] = useState<string[]>([])

  // Refs so the drag handler always sees the latest values.
  const stateRef = useRef(state)
  stateRef.current = state
  const onChangeRef = useRef(onStateChange)
  onChangeRef.current = onStateChange

  // Slide to the new position whenever the state changes.
  useEffect(() => {
    Animated.spring(y, {
      toValue: OFFSET[state],
      useNativeDriver: true,
      damping: 22,
      stiffness: 200,
      mass: 0.8,
    }).start()
  }, [state, y])

  // Dragging the top part moves the sheet; letting go snaps to the nearest step.
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4,
      onPanResponderMove: (_, g) => {
        const next = Math.min(Math.max(OFFSET[stateRef.current] + g.dy, 0), OFFSET.closed)
        y.setValue(next)
      },
      onPanResponderRelease: (_, g) => {
        const index = ORDER.indexOf(stateRef.current)
        let target = stateRef.current
        if (g.dy > 50 || g.vy > 0.8) target = ORDER[Math.min(index + 1, ORDER.length - 1)]
        else if (g.dy < -50 || g.vy < -0.8) target = ORDER[Math.max(index - 1, 0)]

        if (target === stateRef.current) {
          // Not dragged far enough: spring back.
          Animated.spring(y, { toValue: OFFSET[target], useNativeDriver: true }).start()
        } else {
          onChangeRef.current(target)
        }
      },
    })
  ).current

  if (!event) return null

  const isJoined = joinedIds.includes(event.id)

  // Tap Join to join; tap Joined to undo.
  function toggleJoin() {
    if (!event) return
    setJoinedIds((ids) => (ids.includes(event.id) ? ids.filter((id) => id !== event.id) : [...ids, event.id]))
    // TODO: save the join once the team decides how outside events are stored.
  }

  return (
    <Animated.View style={[styles.sheet, { height: SHEET_HEIGHT, transform: [{ translateY: y }] }]}>
      {/* Top part: drag this to move the sheet */}
      <View {...pan.panHandlers}>
        <Pressable
          onPress={() => onChangeRef.current(stateRef.current === 'half' ? 'bar' : 'half')}
          style={styles.handleArea}
          accessibilityRole="button"
          accessibilityLabel="Expand or collapse event details"
        >
          <View style={styles.handle} />
        </Pressable>

        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title} numberOfLines={2}>
              {event.title}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              {event.when}
              {event.where ? ` · ${event.where}` : ''}
            </Text>
          </View>

          {/* Join / Joined */}
          <Pressable
            onPress={toggleJoin}
            style={({ pressed }) => [styles.join, isJoined && styles.joined, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityState={{ selected: isJoined }}
            accessibilityLabel={isJoined ? `Joined ${event.title}. Tap to leave.` : `Join ${event.title}`}
          >
            <Text style={[styles.joinText, isJoined && styles.joinedText]}>{isJoined ? 'Joined' : 'Join'}</Text>
          </Pressable>

          {/* Close */}
          <Pressable
            onPress={() => onChangeRef.current('closed')}
            hitSlop={12}
            style={({ pressed }) => [styles.close, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Close event details"
          >
            <Text style={styles.closeText}>✕</Text>
          </Pressable>
        </View>
      </View>

      {/* The Eventbrite page, scrolling inside the sheet */}
      {event.url ? (
        <WebView source={{ uri: event.url }} style={styles.web} />
      ) : (
        <View style={[styles.web, styles.noPage]}>
          <Text style={styles.meta}>No event page available.</Text>
        </View>
      )}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: SHEET_BG,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    borderTopWidth: 1,
    borderColor: LINE,
    overflow: 'hidden',
  },
  handleArea: { height: 24, alignItems: 'center', justifyContent: 'center' },
  handle: { width: 38, height: 4, borderRadius: 2, backgroundColor: '#B4B2A9' },
  header: {
    height: TOP_HEIGHT - 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderColor: LINE,
  },
  headerText: { flex: 1 },
  title: { color: INK, fontSize: 16, lineHeight: 20, fontWeight: '600' },
  meta: { color: MUTED, fontSize: 13, marginTop: 3 },
  join: { backgroundColor: TEAL, borderRadius: 4, paddingVertical: 8, paddingHorizontal: 14 },
  joinText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  joined: { backgroundColor: SHEET_BG, borderWidth: 1.5, borderColor: TEAL, paddingVertical: 6.5, paddingHorizontal: 12.5 },
  joinedText: { color: TEAL },
  close: { paddingHorizontal: 2 },
  closeText: { color: MUTED, fontSize: 18 },
  pressed: { opacity: 0.85 },
  web: { flex: 1 },
  noPage: { alignItems: 'center', justifyContent: 'center' },
})