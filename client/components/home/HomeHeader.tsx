// Top of the Home tab.
// HomeHeader: a slim teal bar that stays put (Whim! logo, your photo) with the ticker tape across it.
// HomeIntro: the greeting and headline at the top of the scrolling content.
import { Image } from 'expo-image'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { homeColors, homeFonts } from '../../lib/theme'
import { HOME_PAD } from './SectionHeader'
import TickerTape from './TickerTape'

type HeaderProps = {
  name: string | null
  avatarUrl: string | null
  onAvatarPress: () => void
}

export default function HomeHeader({ name, avatarUrl, onAvatarPress }: HeaderProps) {
  const insets = useSafeAreaInsets()
  const initial = (name?.trim()[0] ?? 'W').toUpperCase()

  return (
    <View style={styles.header}>
      <View style={[styles.bar, { paddingTop: insets.top + 2 }]}>
        <Image
          source={require('../../assets/images/brand/whim-logo.png')}
          tintColor={homeColors.butter}
          style={styles.logo}
          contentFit="contain"
          accessibilityLabel="Whim!"
        />
        <Pressable
          onPress={onAvatarPress}
          style={({ pressed }) => [styles.avatar, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Your profile"
        >
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <Text style={styles.avatarInitial}>{initial}</Text>
          )}
        </Pressable>
      </View>
      <TickerTape />
    </View>
  )
}

// "Morning" / "Afternoon" / "Evening" / "Up late".
function greetingFor(hour: number) {
  if (hour < 5) return 'Up late'
  if (hour < 12) return 'Morning'
  if (hour < 17) return 'Afternoon'
  return 'Evening'
}

// What the headline asks about, depending on the time of day.
function whenWord(hour: number) {
  if (hour < 5) return 'right now?'
  if (hour < 12) return 'today?'
  if (hour < 17) return 'this afternoon?'
  return 'tonight?'
}

export function HomeIntro({ name }: { name: string | null }) {
  const [hour] = useState(() => new Date().getHours())
  const firstName = name?.trim().split(/\s+/)[0]

  return (
    <View style={styles.intro}>
      <Text style={styles.greeting}>
        {greetingFor(hour)}
        {firstName ? `, ${firstName}.` : '.'}
      </Text>
      <Text style={styles.headline}>Who’s down for something {whenWord(hour)}</Text>
      <Image
        source={require('../../assets/images/scrapbook/scrap-squiggle.svg')}
        tintColor={homeColors.coral}
        style={styles.squiggle}
        contentFit="contain"
      />
    </View>
  )
}

const styles = StyleSheet.create({
  // Drawn above the scrolling content, so the tilted tape overlaps it.
  header: { zIndex: 2, elevation: 2 },
  bar: {
    backgroundColor: homeColors.deepTeal,
    paddingHorizontal: 18,
    paddingBottom: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logo: { width: 78, height: 42 },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: homeColors.butter,
    backgroundColor: homeColors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarInitial: { color: homeColors.butter, fontFamily: homeFonts.display, fontSize: 17 },
  pressed: { opacity: 0.75 },
  intro: { paddingHorizontal: HOME_PAD, paddingTop: 26 },
  greeting: { color: homeColors.teal, fontFamily: homeFonts.semiBold, fontSize: 15 },
  headline: { color: homeColors.ink, fontFamily: homeFonts.display, fontSize: 31, lineHeight: 36, marginTop: 4 },
  squiggle: { width: 104, height: 18, marginTop: 4, marginLeft: -4 },
})
