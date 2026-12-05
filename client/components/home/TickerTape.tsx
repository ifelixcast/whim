// A strip of butter-yellow tape, slightly tilted, with "what's happening" lines scrolling across it
// like a news ticker. The text is drawn twice in a row so the loop has no gap.
import { useEffect, useState } from 'react'
import { Animated, Easing, ScrollView, StyleSheet, Text, View } from 'react-native'
import { TICKER } from '../../lib/mockHomeData'
import { homeColors, homeFonts } from '../../lib/theme'

const SPEED = 38 // points per second
const LINE = TICKER.map((item) => item.toUpperCase()).join('   ✶   ') + '   ✶   '

export default function TickerTape() {
  const [x] = useState(() => new Animated.Value(0))
  const [copyWidth, setCopyWidth] = useState(0)

  // Once we know how wide one copy is, slide left by exactly that much, forever.
  useEffect(() => {
    if (!copyWidth) return
    x.setValue(0)
    const loop = Animated.loop(
      Animated.timing(x, {
        toValue: -copyWidth,
        duration: (copyWidth / SPEED) * 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    )
    loop.start()
    return () => loop.stop()
  }, [copyWidth, x])

  return (
    <View style={styles.tape} accessibilityRole="text" accessibilityLabel={TICKER.join('. ')}>
      {/* A ScrollView (that can't be scrolled) lets the line be as wide as it needs. */}
      <ScrollView horizontal scrollEnabled={false} showsHorizontalScrollIndicator={false}>
        <Animated.View style={[styles.row, { transform: [{ translateX: x }] }]}>
          <Text style={styles.text} onLayout={(e) => setCopyWidth(e.nativeEvent.layout.width)}>
            {LINE}
          </Text>
          <Text style={styles.text}>{LINE}</Text>
        </Animated.View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  tape: {
    marginHorizontal: -24, // wider than the screen so the tilted ends stay hidden
    marginTop: -18, // overlaps the bottom edge of the teal header, like it's taped across it
    paddingVertical: 8,
    backgroundColor: homeColors.butter,
    borderTopWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: homeColors.ink,
    transform: [{ rotate: '-2deg' }],
  },
  row: { flexDirection: 'row' },
  text: { fontFamily: homeFonts.label, fontSize: 12, letterSpacing: 0.8, color: homeColors.ink },
})
