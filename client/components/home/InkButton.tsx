// The Home tab's button: flat color, an ink outline, and a hard offset shadow, like a printed sticker.
// Pressing it pushes the face down onto its shadow, so it feels like a real button.
// The shadow is a plain view (not a native shadow) so it looks the same on iOS and Android.
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native'
import { homeColors, homeFonts } from '../../lib/theme'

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

const OFFSET = 3
const FILL: Record<Variant, { bg: string; text: string }> = {
  primary: { bg: homeColors.coral, text: '#FFFFFF' },
  secondary: { bg: homeColors.butter, text: homeColors.ink },
  paper: { bg: homeColors.paper, text: homeColors.ink },
  done: { bg: homeColors.teal, text: '#FFFFFF' },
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
  const fill = FILL[variant]
  return (
    <View style={[styles.wrap, block && styles.block, disabled && styles.disabled, style]}>
      <View style={styles.shadow} />
      <Pressable
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled }}
        style={({ pressed }) => [
          styles.face,
          size === 'sm' ? styles.faceSm : styles.faceMd,
          { backgroundColor: fill.bg },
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

const styles = StyleSheet.create({
  // Extra room on the right and bottom for the shadow.
  wrap: { alignSelf: 'flex-start', paddingRight: OFFSET, paddingBottom: OFFSET },
  block: { alignSelf: 'stretch' },
  disabled: { opacity: 0.45 },
  shadow: {
    position: 'absolute',
    left: OFFSET,
    top: OFFSET,
    right: 0,
    bottom: 0,
    borderRadius: 10,
    backgroundColor: homeColors.ink,
  },
  face: {
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: homeColors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faceSm: { paddingHorizontal: 14, paddingVertical: 8 },
  faceMd: { paddingHorizontal: 20, paddingVertical: 13 },
  pressed: { transform: [{ translateX: OFFSET }, { translateY: OFFSET }] },
  textSm: { fontFamily: homeFonts.extraBold, fontSize: 13 },
  textMd: { fontFamily: homeFonts.extraBold, fontSize: 15 },
})
