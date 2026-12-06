// A small dot with a ring that keeps pulsing outward, to show something is happening right now.
import { useEffect, useState } from 'react'
import { Animated, Easing, StyleSheet, View } from 'react-native'
import { homeColors } from '../../lib/theme'

export default function LiveDot({ color = homeColors.coral, size = 8 }: { color?: string; size?: number }) {
  const [pulse] = useState(() => new Animated.Value(0))

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: true })
    )
    loop.start()
    return () => loop.stop()
  }, [pulse])

  const dot = { width: size, height: size, borderRadius: size / 2, backgroundColor: color }
  return (
    <View style={[styles.wrap, { width: size * 2.4, height: size * 2.4 }]}>
      <Animated.View
        style={[
          dot,
          styles.ring,
          {
            opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
            transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 2.4] }) }],
          },
        ]}
      />
      <View style={dot} />
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute' },
})
