// Top of the Home tab.
// HomeHeader: a green gradient bubble that stays put (Whim! logo, your photo), the same
// bubble as the top of the You tab, plus the dark mode button (moon / sun).
// HomeIntro: the greeting and headline, just under the story circles.
import Ionicons from '@expo/vector-icons/Ionicons'
import { Image } from 'expo-image'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import GradientFill, { GradientFallback } from '../GradientFill'
import { homeFonts } from '../../lib/theme'
import { useDarkMode } from '../../context/DarkModeContext'
import { themed } from './useHomeTheme'
import { HOME_PAD } from './SectionHeader'

// Same soft blobs as the You tab's top bubble.
const GRADIENT = {
  css: [
    'radial-gradient(70% 90% at 10% 0%, #B4C8D6, transparent 70%)',
    'radial-gradient(60% 80% at 95% 20%, #7FA66A, transparent 70%)',
    'radial-gradient(70% 90% at 0% 100%, #4A8640, transparent 70%)',
    'linear-gradient(180deg, #A9C0CE, #7EA46E 55%, #5A9148)',
  ].join(', '),
  fallback: { colors: ['#A9C0CE', '#7EA46E', '#5A9148'], locations: [0, 0.55, 1] } as GradientFallback,
}

// The same blue-green bubble at night: the same blobs, dimmed so it sits well on the black page.
const DARK_GRADIENT = {
  css: [
    'radial-gradient(70% 90% at 10% 0%, #5A6F7E, transparent 70%)',
    'radial-gradient(60% 80% at 95% 20%, #4A6A3E, transparent 70%)',
    'radial-gradient(70% 90% at 0% 100%, #2F5A2A, transparent 70%)',
    'linear-gradient(180deg, #53697A, #46663F 55%, #34582C)',
  ].join(', '),
  fallback: { colors: ['#53697A', '#46663F', '#34582C'], locations: [0, 0.55, 1] } as GradientFallback,
}

type HeaderProps = {
  name: string | null
  avatarUrl: string | null
  onAvatarPress: () => void
}

export default function HomeHeader({ name, avatarUrl, onAvatarPress }: HeaderProps) {
  const { styles, c, dark } = useStyles()
  const { toggle } = useDarkMode()
  const insets = useSafeAreaInsets()
  const gradient = dark ? DARK_GRADIENT : GRADIENT
  const initial = (name?.trim()[0] ?? 'W').toUpperCase()

  return (
    <View style={[styles.header, { paddingTop: insets.top }]}>
      <GradientFill css={gradient.css} fallback={gradient.fallback} style={styles.shape} />
      <View style={styles.bar}>
        <Image
          source={require('../../assets/images/brand/whim-logo.png')}
          tintColor={dark ? c.butter : c.brown}
          style={styles.logo}
          contentFit="contain"
          accessibilityLabel="Whim!"
        />
        <View style={styles.right}>
          <Pressable
            onPress={toggle}
            style={({ pressed }) => [styles.modeButton, pressed && styles.pressed]}
            accessibilityRole="switch"
            accessibilityLabel="Dark mode"
            accessibilityState={{ checked: dark }}
            hitSlop={6}
          >
            <Ionicons name={dark ? 'sunny' : 'moon'} size={17} color={dark ? c.butter : c.ink} />
          </Pressable>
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
      </View>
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

export function HomeIntro({ name }: { name: string | null }) {
  const { styles, c } = useStyles()
  const [hour] = useState(() => new Date().getHours())
  const firstName = name?.trim().split(/\s+/)[0]

  return (
    <View style={styles.intro}>
      <Text style={styles.greeting}>
        {greetingFor(hour)}
        {firstName ? `, ${firstName}.` : '.'}
      </Text>
      <Text style={styles.headline}>Go On-A-Whim!</Text>
      <Image
        source={require('../../assets/images/scrapbook/scrap-squiggle.svg')}
        tintColor={c.sage}
        style={styles.squiggle}
        contentFit="contain"
      />
    </View>
  )
}

const useStyles = themed((c) =>
  StyleSheet.create({
  // Drawn above the scrolling content, with its soft shadow falling on it.
  header: {
    zIndex: 2,
    paddingHorizontal: 14,
    paddingBottom: 12,
    shadowColor: c.shadow,
    shadowOpacity: 0.16,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  shape: { borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
  bar: {
    paddingHorizontal: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logo: { width: 60, height: 32 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  // Round frosted button, like the You tab's Share and More buttons.
  modeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.frosted,
    borderWidth: 1,
    borderColor: c.frostedBorder,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: c.paper,
    backgroundColor: c.brown,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarInitial: { color: c.brownText, fontFamily: homeFonts.display, fontSize: 15 },
  pressed: { opacity: 0.75 },
  intro: { paddingHorizontal: HOME_PAD, paddingTop: 14 },
  greeting: {
    color: c.green,
    fontFamily: homeFonts.label,
    fontSize: 13,
    letterSpacing: 1.3,
    textTransform: 'uppercase',
  },
  headline: { color: c.ink, fontFamily: homeFonts.display, fontSize: 25, lineHeight: 32, marginTop: 2 },
  squiggle: { width: 96, height: 14, marginTop: 2, marginLeft: -4 },
})
)
