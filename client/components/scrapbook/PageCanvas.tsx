// Draws one scrapbook page: the paper, a diary-style header line, and every photo,
// text and scrap on it. Used read-only for the small previews on the Scrapbook list,
// and editable on the page editor, Instagram-story style:
//   - tap an item to select it, tap bare paper to deselect
//   - tap the red × on the selected item's corner to delete it
//   - drag with one finger to move
//   - pinch to resize and twist two fingers to tilt (anywhere on the page, for the
//     item under your fingers or the selected one)
// Touches are handled by react-native-gesture-handler (v3 hook API) on the whole page,
// and we work out which item is under the finger ourselves.
import { useEffect, useRef } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useRotationGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler'
import { ScrapbookItem } from '../../../shared/types'
import { PAGE, PAPERS, SCRAPS, TEXT_FONTS, DEFAULT_PAPER } from '../../lib/scrapbook'
import { fonts, scrapbookColors } from '../../lib/theme'

// Size limits for an item, in page units (the page is 300 wide).
const MIN_WIDTH = 20
const MAX_WIDTH = 420
// Extra margin around items when checking what a finger landed on, in page units.
const TOUCH_SLOP = 8
// The delete button on the selected item's corner, in screen points (plus extra room to hit it).
const DELETE_SIZE = 28
const DELETE_SLOP = 8

// Position, size and tilt that gestures can change.
export type ItemChange = Pick<ScrapbookItem, 'x' | 'y' | 'w' | 'rotation'> & { size?: number }

type Props = {
  paper: string
  items: ScrapbookItem[]
  // Width on screen in points; the height follows the 3:4 page shape.
  width: number
  // The three labels across the top, like "NOV '26   WHIM SCRAPBOOK   @sam".
  header: [string, string, string]
  // Temporary links for photos, keyed by storage path (or a local file while uploading).
  photoUrls: Record<string, string>
  editable?: boolean
  selectedId?: string | null
  onSelect?: (id: string | null) => void
  // Called many times during a gesture with the item's new position, size and tilt.
  onChangeItem?: (id: string, change: ItemChange) => void
  // Called when the × on the selected item is tapped.
  onDelete?: (id: string) => void
}

// What the current one- or two-finger gesture is doing to which item.
type Session = {
  id: string
  // Where the item started, plus its on-screen box size in page units (text boxes are
  // narrower than their maximum width `w` when the text is short).
  start: ItemChange & { boxW: number; boxH: number }
  translate: { x: number; y: number }
  scale: number
  rotation: number
  activeGestures: number
}

export default function PageCanvas(props: Props) {
  const { paper, items, width, header, photoUrls, editable = false, selectedId = null } = props
  // How many screen points one page unit is.
  const scale = width / PAGE.width
  const paperInfo = PAPERS[paper] ?? PAPERS[DEFAULT_PAPER]

  // Gesture callbacks read the latest props from here, since they can't rely on re-renders.
  const latest = useRef({ ...props, scale })
  useEffect(() => {
    latest.current = { ...props, scale }
  })
  // Each item's rendered size in page units (measured on layout), for hit-testing.
  const sizes = useRef<Record<string, { w: number; h: number }>>({})
  const session = useRef<Session | null>(null)
  // Which gestures are part of the current session, so each only ends what it started.
  const joined = useRef({ pan: false, pinch: false, twist: false })

  // Finds the top-most item under a point (in page units), allowing for tilt.
  function itemAt(px: number, py: number) {
    const list = latest.current.items
    for (let index = list.length - 1; index >= 0; index -= 1) {
      const item = list[index]
      const { w, h } = sizes.current[item.id] ?? { w: item.w, h: item.w }
      const angle = (-item.rotation * Math.PI) / 180
      const dx = px - (item.x + w / 2)
      const dy = py - (item.y + h / 2)
      const localX = dx * Math.cos(angle) - dy * Math.sin(angle)
      const localY = dx * Math.sin(angle) + dy * Math.cos(angle)
      if (Math.abs(localX) <= w / 2 + TOUCH_SLOP && Math.abs(localY) <= h / 2 + TOUCH_SLOP) return item
    }
    return null
  }

  // Whether a point (in page units) is on the selected item's × button (its top-right corner, tilted with it).
  function onDeleteButton(px: number, py: number) {
    const { selectedId: selected, items: list, scale: s, onDelete } = latest.current
    const item = onDelete ? list.find((entry) => entry.id === selected) : undefined
    if (!item) return false
    const { w, h } = sizes.current[item.id] ?? { w: item.w, h: item.w }
    const angle = (item.rotation * Math.PI) / 180
    const cornerX = item.x + w / 2 + (w / 2) * Math.cos(angle) + (h / 2) * Math.sin(angle)
    const cornerY = item.y + h / 2 + (w / 2) * Math.sin(angle) - (h / 2) * Math.cos(angle)
    return Math.hypot(px - cornerX, py - cornerY) <= (DELETE_SIZE / 2 + DELETE_SLOP) / s
  }

  // Starts (or joins) a gesture on the item under the finger. Two-finger gestures can also
  // act on the selected item from anywhere on the page. Returns false if there's nothing to move.
  function beginGesture(screenX: number, screenY: number, useSelected: boolean) {
    if (session.current) {
      session.current.activeGestures += 1
      return true
    }
    const { scale: s, selectedId: selected, items: list } = latest.current
    const target =
      itemAt(screenX / s, screenY / s) ?? (useSelected ? list.find((item) => item.id === selected) : undefined) ?? null
    if (!target) return false
    session.current = {
      id: target.id,
      start: {
        x: target.x,
        y: target.y,
        w: target.w,
        rotation: target.rotation,
        size: target.kind === 'text' ? target.size : undefined,
        boxW: sizes.current[target.id]?.w ?? target.w,
        boxH: sizes.current[target.id]?.h ?? target.w,
      },
      translate: { x: 0, y: 0 },
      scale: 1,
      rotation: 0,
      activeGestures: 1,
    }
    latest.current.onSelect?.(target.id)
    return true
  }

  // Combines the drag, pinch and twist so far into the item's new position, size and tilt.
  // Resizing keeps the item's center in place, like Instagram stories.
  function applyGesture() {
    const current = session.current
    if (!current) return
    const { start } = current
    const w = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, start.w * current.scale))
    const grow = w / start.w
    const boxW = start.boxW * grow
    const x = start.x + current.translate.x - (boxW - start.boxW) / 2
    const y = start.y + current.translate.y - (start.boxH * grow - start.boxH) / 2
    latest.current.onChangeItem?.(current.id, {
      // Keep at least part of the item on the page so it can't get lost.
      x: Math.min(PAGE.width - boxW * 0.3, Math.max(-boxW * 0.7, x)),
      y: Math.min(PAGE.height - 20, Math.max(-20, y)),
      w,
      rotation: start.rotation + current.rotation,
      size: start.size === undefined ? undefined : start.size * grow,
    })
  }

  // Called when one of the gestures ends; the session ends when all of them have.
  function endGesture(gesture: 'pan' | 'pinch' | 'twist') {
    if (!joined.current[gesture]) return
    joined.current[gesture] = false
    const current = session.current
    if (!current) return
    current.activeGestures -= 1
    if (current.activeGestures <= 0) session.current = null
  }

  // Tap: select what's under the finger, or deselect on bare paper.
  const tap = useTapGesture({
    disableReanimated: true,
    enabled: editable,
    onActivate: (event) => {
      const s = latest.current.scale
      const { selectedId: selected, onDelete } = latest.current
      if (selected && onDelete && onDeleteButton(event.x / s, event.y / s)) return onDelete(selected)
      latest.current.onSelect?.(itemAt(event.x / s, event.y / s)?.id ?? null)
    },
  })

  // One-finger drag (two fingers move it too, using the point between them).
  const pan = usePanGesture({
    disableReanimated: true,
    enabled: editable,
    averageTouches: true,
    onActivate: (event) => {
      // Where the finger first went down = current position minus how far it has moved.
      joined.current.pan = beginGesture(
        event.x - event.translationX,
        event.y - event.translationY,
        event.numberOfPointers >= 2
      )
    },
    onUpdate: (event) => {
      if (!session.current || !joined.current.pan) return
      const s = latest.current.scale
      session.current.translate = { x: event.translationX / s, y: event.translationY / s }
      applyGesture()
    },
    onDeactivate: () => endGesture('pan'),
  })

  // Pinch to resize.
  const pinch = usePinchGesture({
    disableReanimated: true,
    enabled: editable,
    onActivate: (event) => {
      joined.current.pinch = beginGesture(event.focalX, event.focalY, true)
    },
    onUpdate: (event) => {
      if (!session.current || !joined.current.pinch) return
      session.current.scale = event.scale
      applyGesture()
    },
    onDeactivate: () => endGesture('pinch'),
  })

  // Twist two fingers to tilt.
  const twist = useRotationGesture({
    disableReanimated: true,
    enabled: editable,
    onActivate: (event) => {
      joined.current.twist = beginGesture(event.anchorX, event.anchorY, true)
    },
    onUpdate: (event) => {
      if (!session.current || !joined.current.twist) return
      session.current.rotation = (event.rotation * 180) / Math.PI
      applyGesture()
    },
    onDeactivate: () => endGesture('twist'),
  })

  const gestures = useSimultaneousGestures(tap, pan, pinch, twist)

  const page = (
    <View style={{ width, height: width * (PAGE.height / PAGE.width), overflow: 'hidden' }}>
      <Image source={paperInfo.source} style={StyleSheet.absoluteFill} contentFit="fill" />

      {/* Diary header line: date, "WHIM SCRAPBOOK", @username. */}
      <View style={[styles.header, { top: 14 * scale, paddingHorizontal: 16 * scale }]} pointerEvents="none">
        {header.map((label, index) => (
          <Text
            key={index}
            numberOfLines={1}
            style={[
              styles.headerText,
              { fontSize: 7.5 * scale, color: paperInfo.ink },
              index === 1 && styles.headerCenter,
              index === 2 && styles.headerRight,
            ]}
          >
            {label}
          </Text>
        ))}
      </View>

      {/* Items never take touches themselves; the gesture detector on the page does. */}
      {items.map((item) => (
        <View
          key={item.id}
          pointerEvents="none"
          onLayout={(event) => {
            const { width: boxWidth, height: boxHeight } = event.nativeEvent.layout
            sizes.current[item.id] = { w: boxWidth / scale, h: boxHeight / scale }
          }}
          style={{
            position: 'absolute',
            left: item.x * scale,
            top: item.y * scale,
            // Text boxes shrink to fit their text, wrapping at `w`; everything else is exactly `w` wide.
            ...(item.kind === 'text' ? { maxWidth: item.w * scale } : { width: item.w * scale }),
            height: item.kind === 'scrap' && SCRAPS[item.scrap] ? item.w * SCRAPS[item.scrap].aspect * scale : undefined,
            transform: [{ rotate: `${item.rotation}deg` }],
          }}
        >
          <ItemContent item={item} scale={scale} photoUrl={item.kind === 'photo' ? photoUrls[item.path] : undefined} />
          {item.id === selectedId && editable ? <View style={styles.selection} /> : null}
          {item.id === selectedId && editable && props.onDelete ? (
            <View style={styles.deleteButton}>
              <Text style={styles.deleteIcon}>×</Text>
            </View>
          ) : null}
        </View>
      ))}
    </View>
  )

  return editable ? <GestureDetector gesture={gestures}>{page}</GestureDetector> : page
}

// What an item looks like, without any positioning.
function ItemContent({ item, scale, photoUrl }: { item: ScrapbookItem; scale: number; photoUrl?: string }) {
  if (item.kind === 'photo') {
    // print = white border like a printed photo; polaroid = deeper bottom edge; plain = no border.
    const pad = item.frame === 'plain' ? 0 : 6 * scale
    const bottom = item.frame === 'polaroid' ? 24 * scale : pad
    return (
      <View style={[styles.photoFrame, { padding: pad, paddingBottom: bottom }]}>
        {photoUrl ? (
          <Image source={{ uri: photoUrl }} style={{ width: '100%', aspectRatio: 1 / item.aspect }} contentFit="cover" />
        ) : (
          <View style={[styles.photoMissing, { aspectRatio: 1 / item.aspect }]} />
        )}
      </View>
    )
  }

  if (item.kind === 'text') {
    const font = TEXT_FONTS[item.font] ?? TEXT_FONTS.hand
    const size = item.size * scale
    return (
      <View
        style={
          item.label
            ? [styles.textLabel, { paddingHorizontal: 8 * scale, paddingVertical: 3 * scale }]
            : undefined
        }
      >
        <Text style={{ fontFamily: font.family, fontSize: size, lineHeight: size * font.lineHeight, color: item.color }}>
          {item.text}
        </Text>
      </View>
    )
  }

  const scrap = SCRAPS[item.scrap]
  if (!scrap) return null
  return <Image source={scrap.source} style={styles.fill} contentFit="contain" />
}

const styles = StyleSheet.create({
  // Header line across the top of the page.
  header: { position: 'absolute', left: 0, right: 0, flexDirection: 'row' },
  headerText: { flex: 1, fontFamily: fonts.monoBold, letterSpacing: 0.4 },
  headerCenter: { textAlign: 'center' },
  headerRight: { textAlign: 'right' },
  // Photos: white print border with a soft shadow, and a grey box while the photo loads.
  photoFrame: { backgroundColor: '#FFFFFF', boxShadow: '0px 3px 8px -3px rgba(0, 0, 0, 0.45)' },
  photoMissing: { width: '100%', backgroundColor: '#D9D4CB' },
  // Translucent tape strip behind text with "tape label" turned on.
  textLabel: { backgroundColor: 'rgba(255, 255, 255, 0.72)', alignSelf: 'flex-start' },
  // Scrap artwork fills its item box.
  fill: { width: '100%', height: '100%' },
  // Red × on the selected item's top-right corner (taps are caught by the page's tap gesture).
  deleteButton: {
    position: 'absolute',
    top: -DELETE_SIZE / 2,
    right: -DELETE_SIZE / 2,
    width: DELETE_SIZE,
    height: DELETE_SIZE,
    borderRadius: DELETE_SIZE / 2,
    backgroundColor: scrapbookColors.selection,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 2px 6px rgba(0, 0, 0, 0.3)',
  },
  deleteIcon: { color: '#FFFFFF', fontSize: 18, lineHeight: 20, fontFamily: fonts.bold },
  // Dashed outline around the selected item.
  selection: {
    position: 'absolute',
    top: -5,
    left: -5,
    right: -5,
    bottom: -5,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: scrapbookColors.selection,
    borderRadius: 4,
  },
})
