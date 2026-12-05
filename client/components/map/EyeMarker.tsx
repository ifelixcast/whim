// The "you" marker on the map: a friendly, goofy eye that blinks and glances side to side.
// Built only from Views (no SVG), so it renders reliably inside a map marker.
// When `landedAt` changes (the eye just hopped somewhere), it does a quick double-blink.
import { useEffect, useRef } from 'react'
import { Animated, Easing, StyleSheet, View } from 'react-native'

const TEAL = '#0F7C7A'
const CREAM = '#FFFBF0'
const INK = '#14303A'
const BLUSH = '#F0997B'

const EYE = 26 // eye diameter
const PUPIL = 12

type Props = { landedAt?: number }

export default function EyeMarker({ landedAt = 0 }: Props) {
  const blink = useRef(new Animated.Value(1)).current // 1 = open, close to 0 = shut
  const look = useRef(new Animated.Value(0)).current // pupil left/right shift

  useEffect(() => {
    // Blink every few seconds.
    const blinking = Animated.loop(
      Animated.sequence([
        Animated.delay(2800),
        Animated.timing(blink, { toValue: 0.08, duration: 90, useNativeDriver: true }),
        Animated.timing(blink, { toValue: 1, duration: 110, useNativeDriver: true }),
      ])
    )

    // Glance left, then right, then back to center.
    const ease = Easing.inOut(Easing.quad)
    const glancing = Animated.loop(
      Animated.sequence([
        Animated.delay(700),
        Animated.timing(look, { toValue: -3, duration: 400, easing: ease, useNativeDriver: true }),
        Animated.delay(900),
        Animated.timing(look, { toValue: 3, duration: 600, easing: ease, useNativeDriver: true }),
        Animated.delay(900),
        Animated.timing(look, { toValue: 0, duration: 400, easing: ease, useNativeDriver: true }),
      ])
    )

    blinking.start()
    glancing.start()
    return () => {
      blinking.stop()
      glancing.stop()
    }
  }, [blink, look])

  // Double-blink each time the eye lands somewhere new.
  useEffect(() => {
    if (!landedAt) return
    Animated.sequence([
      Animated.timing(blink, { toValue: 0.08, duration: 80, useNativeDriver: true }),
      Animated.timing(blink, { toValue: 1, duration: 90, useNativeDriver: true }),
      Animated.delay(80),
      Animated.timing(blink, { toValue: 0.08, duration: 80, useNativeDriver: true }),
      Animated.timing(blink, { toValue: 1, duration: 90, useNativeDriver: true }),
    ]).start()
  }, [landedAt, blink])

  return (
    <View style={styles.wrap} collapsable={false} accessibilityLabel="Your location">
      <View style={[styles.lash, { left: 9, top: 9, transform: [{ rotate: '-40deg' }] }]} />
      <View style={[styles.lash, { left: 17, top: 6, transform: [{ rotate: '-12deg' }] }]} />
      <View style={[styles.lash, { left: 25, top: 6, transform: [{ rotate: '12deg' }] }]} />
      <View style={[styles.lash, { left: 33, top: 9, transform: [{ rotate: '40deg' }] }]} />

      <View style={[styles.blush, { left: 4 }]} />
      <View style={[styles.blush, { right: 4 }]} />

      <Animated.View style={[styles.eye, { transform: [{ scaleY: blink }] }]}>
        <Animated.View style={[styles.pupil, { transform: [{ translateX: look }] }]}>
          <View style={styles.sparkleBig} />
          <View style={styles.sparkleSmall} />
        </Animated.View>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { width: 44, height: 44 },
  lash: {
    position: 'absolute',
    width: 2.2,
    height: 7,
    borderRadius: 1.1,
    backgroundColor: INK,
  },
  blush: {
    position: 'absolute',
    top: 35,
    width: 7,
    height: 4.4,
    borderRadius: 3,
    backgroundColor: BLUSH,
    opacity: 0.75,
  },
  eye: {
    position: 'absolute',
    left: 22 - EYE / 2,
    top: 26 - EYE / 2,
    width: EYE,
    height: EYE,
    borderRadius: EYE / 2,
    backgroundColor: CREAM,
    borderWidth: 2.4,
    borderColor: TEAL,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  pupil: {
    width: PUPIL,
    height: PUPIL,
    borderRadius: PUPIL / 2,
    backgroundColor: INK,
    marginTop: 2,
    marginLeft: 2,
  },
  sparkleBig: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: CREAM,
  },
  sparkleSmall: {
    position: 'absolute',
    bottom: 2.5,
    left: 3,
    width: 2,
    height: 2,
    borderRadius: 1,
    backgroundColor: CREAM,
  },
})