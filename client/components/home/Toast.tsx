// A short message that slides up above the tab bar, then slides away by itself.
// Show one by changing `message` (with a new `id`, so the same text can show twice in a row).
import { useEffect, useState } from 'react'
import { Animated, StyleSheet, Text } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { homeColors, homeFonts } from '../../lib/theme'

const TAB_BAR_SPACE = 74 + 16 + 14 // tab bar height, its gap from the edge, and a little air

export type ToastMessage = { id: number; text: string }

export default function Toast({ toast }: { toast: ToastMessage | null }) {
  const insets = useSafeAreaInsets()
  const [anim] = useState(() => new Animated.Value(0))

  useEffect(() => {
    if (!toast) return
    anim.setValue(0)
    const sequence = Animated.sequence([
      Animated.spring(anim, { toValue: 1, friction: 7, tension: 90, useNativeDriver: true }),
      Animated.delay(2200),
      Animated.timing(anim, { toValue: 0, duration: 220, useNativeDriver: true }),
    ])
    sequence.start()
    return () => sequence.stop()
  }, [toast, anim])

  if (!toast) return null
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.toast,
        {
          bottom: TAB_BAR_SPACE + insets.bottom,
          opacity: anim,
          transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
        },
      ]}
    >
      <Text style={styles.text}>{toast.text}</Text>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 24,
    right: 24,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 23,
    backgroundColor: homeColors.brown,
    shadowColor: homeColors.brown,
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  text: { color: homeColors.brownText, fontFamily: homeFonts.semiBold, fontSize: 14, textAlign: 'center' },
})
