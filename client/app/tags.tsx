// Tags popup: shown once after a new account is created.
// Pick what you're into; the choices are saved to profiles.interests (the "Into" chips).
import { router } from 'expo-router'
import { useState } from 'react'
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { brand, fonts, profileColors } from '../lib/theme'

// Tags to choose from.
const TAGS = [
  'Food', 'Coffee', 'Art', 'Music', 'Hiking', 'Fitness', 'Games', 'Movies',
  'Books', 'Photography', 'Beach', 'Nightlife', 'Study', 'Sports', 'Shopping', 'Travel',
]

export default function Tags() {
  const { session, setNeedsTags } = useAuth()
  const [selected, setSelected] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  // Adds or removes a tag from the selection.
  function toggle(tag: string) {
    setSelected((current) => (current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag]))
  }

  // Closes the popup and clears the new-account flag.
  function close() {
    setNeedsTags(false)
    router.back()
  }

  // Saves the selection to the profile, then closes.
  async function save() {
    if (!session) return
    setBusy(true)
    const { error } = await supabase.from('profiles').update({ interests: selected }).eq('id', session.user.id)
    setBusy(false)
    if (error) return Alert.alert('Could not save tags', error.message)
    close()
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>What are you into?</Text>
      <Text style={styles.subtitle}>Pick a few tags so we can find activities you'll like.</Text>

      <ScrollView contentContainerStyle={styles.chips}>
        {TAGS.map((tag) => {
          const on = selected.includes(tag)
          return (
            <Pressable
              key={tag}
              onPress={() => toggle(tag)}
              style={[styles.chip, on && styles.chipOn]}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
            >
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{tag}</Text>
            </Pressable>
          )
        })}
      </ScrollView>

      <Pressable style={[styles.button, busy && { opacity: 0.7 }]} onPress={save} disabled={busy} accessibilityRole="button">
        <Text style={styles.buttonText}>{selected.length ? 'Done' : 'Continue'}</Text>
      </Pressable>
      <Pressable onPress={close} disabled={busy} style={styles.skip} accessibilityRole="button">
        <Text style={styles.skipText}>Skip for now</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: brand.cream, padding: 24, paddingTop: 32 },
  title: { fontFamily: fonts.bold, fontSize: 28, color: brand.deepTeal },
  subtitle: { fontFamily: fonts.regular, fontSize: 16, color: brand.deepTeal, marginTop: 8, marginBottom: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingBottom: 16 },
  // Same look as the "Into" chips on the profile card: white rounded pill with a light border.
  chip: {
    height: 36,
    paddingHorizontal: 14.5,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: profileColors.border,
    backgroundColor: profileColors.card,
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: profileColors.header, borderColor: profileColors.header },
  chipText: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20.3, color: profileColors.ink },
  chipTextOn: { color: '#fff' },
  button: { height: 50, borderRadius: 18, backgroundColor: brand.green, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontFamily: fonts.bold, fontSize: 20, color: brand.cream },
  skip: { alignSelf: 'center', padding: 14 },
  skipText: { fontFamily: fonts.semiBold, fontSize: 16, color: brand.deepTeal },
})
