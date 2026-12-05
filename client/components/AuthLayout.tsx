// Shared look for the logged-out screens (Sign in and Create account): green background,
// the Whim! logo at the top, and the form passed in as children. Also exports the form styles.
import { PropsWithChildren } from 'react'
import { KeyboardAvoidingView, Platform, StyleSheet, useWindowDimensions, View } from 'react-native'
import { Image } from 'expo-image'
import { brand, fonts } from '../lib/theme'

// Figma frame is 393pt wide; the logo scales with screen width.
const FRAME_WIDTH = 393
const LOGO = { width: 389, height: 211.561, left: 6 }
// The Figma fill rectangle ends before the mask does, hiding the specks under the letters.
const LOGO_VISIBLE_HEIGHT = 166.52

export default function AuthLayout({ children }: PropsWithChildren) {
  const { width } = useWindowDimensions()
  const scale = width / FRAME_WIDTH

  return (
    <KeyboardAvoidingView style={authStyles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Spacers use the Figma vertical gaps as flex weights so the layout keeps its proportions on any height. */}
      <View style={{ flex: 150 }} />

      {/* The logo PNG is an alpha mask in Figma; tinting it reproduces the masked butter fill. */}
      <View style={{ height: LOGO_VISIBLE_HEIGHT * scale, overflow: 'hidden' }}>
        <Image
          source={require('../assets/images/brand/whim-logo.png')}
          tintColor={brand.cream}
          contentFit="contain"
          accessibilityLabel="Whim!"
          style={{ width: LOGO.width * scale, height: LOGO.height * scale, marginLeft: LOGO.left * scale }}
        />
      </View>

      <View style={{ flex: 106.5 }} />

      {children}

      <View style={{ flex: 207 }} />
    </KeyboardAvoidingView>
  )
}

export const authStyles = StyleSheet.create({
  // Green background behind everything.
  container: { flex: 1, backgroundColor: brand.green },
  // Fields and button share the Figma 45pt / 39pt side insets.
  input: {
    height: 50,
    marginLeft: 45,
    marginRight: 39,
    paddingHorizontal: 10,
    borderRadius: 18,
    backgroundColor: brand.cream,
    fontFamily: fonts.regular,
    fontSize: 24,
    color: brand.deepTeal,
  },
  inputGap: { marginTop: 19 },
  // Error / info text under the fields. Shown on the screen itself because Alert.alert does nothing on web.
  message: {
    marginLeft: 45,
    marginRight: 39,
    marginTop: 12,
    fontFamily: fonts.semiBold,
    fontSize: 16,
    lineHeight: 20,
    color: brand.cream,
    textAlign: 'center',
  },
  // Cream main button and the smaller link under it.
  button: {
    height: 50,
    marginTop: 32,
    marginLeft: 45,
    marginRight: 39,
    borderRadius: 18,
    backgroundColor: brand.creamButton,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 28, color: brand.deepTeal, textAlign: 'center' },
  linkButton: { marginTop: 18, alignSelf: 'center', opacity: 0.85 },
  linkText: { fontFamily: fonts.semiBold, fontSize: 20, lineHeight: 21.75, color: brand.cream, textAlign: 'center' },
  pressed: { opacity: 0.7 },
})
