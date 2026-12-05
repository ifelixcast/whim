// The Home tab's section dial, styled like a radio tuning dial.
// DialHandle: a small tab on the left edge (shows the section you're in). Tap it, or drag it
//   to the right, to open the dial.
// SectionDial: pops out from the left edge over a dark tint that fades the rest of the app.
//   The page scrolls behind it as you spin it; letting go snaps to the nearest section and
//   tucks the dial away. Tap a section name to jump straight there; tap the tint to close.
// The parent turns the wheel (`rotation`) from the page's scroll position.
import { useEffect, useState } from 'react'
import { Animated, Easing, Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler'
import { homeColors, homeFonts } from '../../lib/theme'

export const STEP_DEGREES = 30 // angle between two sections on the wheel
const RADIUS = 250
const OPEN_WIDTH = 200 // how much of the wheel shows when it's out
const DRAG_STEP = 72 // points of drag per section
const LABEL_WIDTH = 150
const TICK_EVERY = 6

export type DialStop = { label: string; detail: string }

// Where a point at `angle` degrees and `distance` from the wheel's center sits inside the wheel box.
function onRim(angle: number, distance: number) {
  const rad = (angle * Math.PI) / 180
  return { x: RADIUS + distance * Math.cos(rad), y: RADIUS + distance * Math.sin(rad) }
}

// ---- The closed state: a tab on the left edge ----
export function DialHandle({ active, onOpen }: { active: number; onOpen: () => void }) {
  // Dragging the tab to the right opens the dial too.
  const pull = usePanGesture({
    disableReanimated: true,
    activeOffsetX: 12,
    failOffsetY: [-14, 14],
    onActivate: onOpen,
  })

  return (
    <GestureDetector gesture={pull}>
      <Pressable
        onPress={onOpen}
        hitSlop={{ top: 10, bottom: 10, right: 14 }}
        style={({ pressed }) => [styles.handle, pressed && styles.handlePressed]}
        accessibilityRole="button"
        accessibilityLabel="Open the section dial"
      >
        <View style={styles.handleTick} />
        <Text style={styles.handleNumber}>{String(active + 1).padStart(2, '0')}</Text>
        <View style={styles.handleTick} />
      </Pressable>
    </GestureDetector>
  )
}

// ---- The open dial ----
type Props = {
  stops: DialStop[]
  rotation: Animated.AnimatedInterpolation<string> | string
  active: number
  onClose: () => void // called after the closing animation; the parent then stops rendering this
  onJump: (index: number) => void // scroll the page to a section
  onDragStart: () => void
  onDrag: (steps: number) => void // sections moved since the drag started (fractional)
  onDragEnd: (steps: number) => void // snap to the nearest section
}

export default function SectionDial({ stops, rotation, active, onClose, onJump, onDragStart, onDrag, onDragEnd }: Props) {
  const { height } = useWindowDimensions()
  const [shown] = useState(() => new Animated.Value(0)) // 0 = tucked away, 1 = out
  const centerY = height * 0.46

  // Pop out when opened.
  useEffect(() => {
    Animated.spring(shown, { toValue: 1, friction: 8, tension: 70, useNativeDriver: true }).start()
  }, [shown])

  // Slide back in (after `delay`), then let the parent remove the dial.
  function close(delay = 0) {
    Animated.timing(shown, {
      toValue: 0,
      duration: 200,
      delay,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(() => onClose())
  }

  function pick(index: number) {
    onJump(index)
    close(320) // long enough to see the wheel turn to it
  }

  // Spin: the page follows the finger; letting go snaps to a section and closes.
  const spin = usePanGesture({
    disableReanimated: true,
    activeOffsetY: [-6, 6],
    onActivate: onDragStart,
    onUpdate: (event) => onDrag(-event.translationY / DRAG_STEP),
    onDeactivate: (event) => {
      onDragEnd(-event.translationY / DRAG_STEP)
      close(450)
    },
  })

  const ticks: number[] = []
  for (let a = -90; a <= 90 + STEP_DEGREES * stops.length; a += TICK_EVERY) ticks.push(a)

  const slide = shown.interpolate({ inputRange: [0, 1], outputRange: [-OPEN_WIDTH - 30, 0] })

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={() => close()}>
      {/* Android needs its own gesture root inside a Modal. */}
      <GestureHandlerRootView style={styles.fill}>
        {/* The tint over the rest of the app; tap it to close. */}
        <Animated.View style={[StyleSheet.absoluteFill, styles.tint, { opacity: shown }]}>
          <Pressable style={styles.fill} onPress={() => close()} accessibilityLabel="Close the section dial" />
        </Animated.View>

        <Animated.Text style={[styles.hint, { top: centerY + 120, opacity: shown }]} pointerEvents="none">
          spin it, or tap{'\n'}a section
        </Animated.Text>

        <GestureDetector gesture={spin}>
          <Animated.View
            style={[styles.dialArea, { top: centerY - RADIUS, transform: [{ translateX: slide }] }]}
            accessibilityRole="adjustable"
            accessibilityLabel={`Section dial, ${stops[active].label}`}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }, { name: 'escape' }]}
            onAccessibilityAction={(e) => {
              if (e.nativeEvent.actionName === 'increment') pick(Math.min(active + 1, stops.length - 1))
              if (e.nativeEvent.actionName === 'decrement') pick(Math.max(active - 1, 0))
              if (e.nativeEvent.actionName === 'escape') close()
            }}
          >
            <Animated.View style={[styles.wheel, { left: OPEN_WIDTH - RADIUS * 2, transform: [{ rotate: rotation }] }]}>
              <View style={styles.innerRing} />

              {/* Tick marks around the rim. */}
              {ticks.map((angle) => {
                const p = onRim(angle, RADIUS - 8)
                return (
                  <View
                    key={angle}
                    style={[styles.tick, { left: p.x - 5, top: p.y - 0.75, transform: [{ rotate: `${angle}deg` }] }]}
                  />
                )
              })}

              {/* Section names, reading out toward the rim, each with a butter mark at the rim. */}
              {stops.map((stop, i) => {
                const angle = i * STEP_DEGREES
                const p = onRim(angle, RADIUS - 30 - LABEL_WIDTH / 2)
                const isActive = i === active
                return (
                  <Pressable
                    key={stop.label}
                    onPress={() => pick(i)}
                    style={[styles.label, { left: p.x - LABEL_WIDTH / 2, top: p.y - 28, transform: [{ rotate: `${angle}deg` }] }]}
                    accessibilityRole="button"
                    accessibilityLabel={`Jump to ${stop.label}`}
                  >
                    <View style={[styles.major, isActive && styles.majorActive]} />
                    <Text style={[styles.number, isActive && styles.textActive]}>{String(i + 1).padStart(2, '0')}</Text>
                    <Text style={[styles.name, isActive && styles.textActive]} numberOfLines={1}>
                      {stop.label}
                    </Text>
                    <Text style={[styles.detail, isActive && styles.detailActive]} numberOfLines={1}>
                      {stop.detail.toUpperCase()}
                    </Text>
                  </Pressable>
                )
              })}
            </Animated.View>

            {/* The pointer. */}
            <View style={[styles.pointer, { top: RADIUS - 10 }]} pointerEvents="none" />
          </Animated.View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  tint: { backgroundColor: 'rgba(14,46,43,0.62)' },
  hint: {
    position: 'absolute',
    left: OPEN_WIDTH + 34,
    color: homeColors.cream,
    fontFamily: homeFonts.hand,
    fontSize: 20,
    lineHeight: 21,
    transform: [{ rotate: '-6deg' }],
  },
  // The part of the screen the wheel and pointer live in.
  dialArea: { position: 'absolute', left: 0, width: OPEN_WIDTH + 14, height: RADIUS * 2 },
  wheel: {
    position: 'absolute',
    top: 0,
    width: RADIUS * 2,
    height: RADIUS * 2,
    borderRadius: RADIUS,
    backgroundColor: homeColors.deepTeal,
    borderWidth: 2,
    borderColor: homeColors.ink,
  },
  innerRing: {
    position: 'absolute',
    left: 190,
    top: 190,
    width: (RADIUS - 190) * 2,
    height: (RADIUS - 190) * 2,
    borderRadius: RADIUS - 190,
    borderWidth: 1,
    borderColor: 'rgba(247,240,230,0.16)',
  },
  tick: { position: 'absolute', width: 10, height: 1.5, backgroundColor: 'rgba(247,240,230,0.3)' },
  label: { position: 'absolute', width: LABEL_WIDTH, height: 56, alignItems: 'flex-end', justifyContent: 'center' },
  major: {
    position: 'absolute',
    right: -26,
    top: 27,
    width: 18,
    height: 2,
    backgroundColor: 'rgba(255,239,170,0.5)',
  },
  majorActive: { backgroundColor: homeColors.butter },
  number: { color: 'rgba(247,240,230,0.45)', fontFamily: homeFonts.display, fontSize: 13, lineHeight: 15 },
  name: { color: 'rgba(247,240,230,0.55)', fontFamily: homeFonts.display, fontSize: 22, lineHeight: 26 },
  detail: { color: 'rgba(247,240,230,0.4)', fontFamily: homeFonts.label, fontSize: 9.5, letterSpacing: 0.8 },
  textActive: { color: homeColors.butter },
  detailActive: { color: homeColors.mint },
  // A left-pointing triangle, drawn with borders.
  pointer: {
    position: 'absolute',
    left: OPEN_WIDTH - 6,
    width: 0,
    height: 0,
    borderTopWidth: 10,
    borderBottomWidth: 10,
    borderRightWidth: 16,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderRightColor: homeColors.coral,
  },
  // The closed tab on the left edge.
  handle: {
    width: 22,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 5,
    backgroundColor: homeColors.deepTeal,
    borderWidth: 1.5,
    borderLeftWidth: 0,
    borderColor: homeColors.ink,
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
  },
  handlePressed: { backgroundColor: homeColors.ink },
  handleTick: { width: 8, height: 1.5, backgroundColor: homeColors.butter },
  handleNumber: {
    color: homeColors.butter,
    fontFamily: homeFonts.display,
    fontSize: 12,
    transform: [{ rotate: '90deg' }],
    marginVertical: 3,
  },
})
