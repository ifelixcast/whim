// The Home tab's button: a rounded pill with a soft shadow, like the You tab's Edit profile button.
// primary = brown, secondary = cream (on dark photos and cards), paper = white-ish, done = green.
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native'
import { HomeColors, homeFonts } from '../../lib/theme'
import { themed } from './useHomeTheme'

type Variant = 'primary' | 'secondary' | 'paper' | 'done'

type Props = {
  label: string
  onPress: () => void
  variant?: Variant
  size?: 'sm' | 'md'
  block?: boolean // stretch to the full width
  disabled?: boolean
  accessibilityLabel?: string
  style?: StyleProp<ViewStyle>
}

function fillFor(variant: Variant, c: HomeColors) {
  const fills: Record<Variant, { bg: string; text: string }> = {
    primary: { bg: c.brown, text: c.brownText },
    secondary: { bg: c.paper, text: c.ink },
    paper: { bg: c.paper, text: c.ink },
    done: { bg: c.green, text: c.page },
  }
  return fills[variant]
}
export default function InkButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  block = false,
  disabled = false,
  accessibilityLabel,
  style,
}: Props) {
  const { styles, c } = useStyles()
  const fill = fillFor(variant, c)
  return (
    <View style={[styles.wrap, block && styles.block, disabled && styles.disabled, style]}>
      <Pressable
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled }}
        style={({ pressed }) => [
          styles.face,
          size === 'sm' ? styles.faceSm : styles.faceMd,
          { backgroundColor: fill.bg, shadowColor: fill.bg },
          variant === 'paper' && styles.outlined,
          pressed && styles.pressed,
        ]}
      >
        <Text style={[size === 'sm' ? styles.textSm : styles.textMd, { color: fill.text }]} numberOfLines={1}>
          {label}
        </Text>
      </Pressable>
    </View>
  )
}

const useStyles = themed((c) =>
  StyleSheet.create({
  wrap: { alignSelf: 'flex-start' },
  block: { alignSelf: 'stretch' },
  disabled: { opacity: 0.45 },
  face: {
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },
  // The light button gets a thin line so it still reads as a button on cream cards.
  outlined: { borderWidth: 1, borderColor: c.line, shadowColor: c.shadow, shadowOpacity: 0.1 },
  faceSm: { paddingHorizontal: 16, height: 36 },
  faceMd: { paddingHorizontal: 22, height: 46 },
  pressed: { opacity: 0.75 },
  textSm: { fontFamily: homeFonts.label, fontSize: 13 },
  textMd: { fontFamily: homeFonts.label, fontSize: 15 },
})
)
