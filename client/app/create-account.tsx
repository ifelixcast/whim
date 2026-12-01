// Create account screen: where new users register (opened from "Create account" on Sign in).
// After a successful sign-up the tags popup opens (see needsTags in AuthContext).
import { useState } from 'react'
import { Pressable, Text, TextInput } from 'react-native'
import { Link } from 'expo-router'
import { supabase } from '../lib/supabase'
import { brand } from '../lib/theme'
import { useAuth } from '../context/AuthContext'
import AuthLayout, { authStyles as styles } from '../components/AuthLayout'

export default function CreateAccount() {
  const { setNeedsTags } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  // Checks the form, then creates the account in Supabase.
  async function register() {
    if (!email.trim() || !password) return setMessage('Enter your email and a password first.')
    // Supabase rejects passwords shorter than 6 characters by default.
    if (password.length < 6) return setMessage('Use a password with at least 6 characters.')
    if (password !== confirm) return setMessage('Passwords do not match.')

    setMessage('')
    setBusy(true)
    // Flag set before signing up so the tags popup opens as soon as the session arrives.
    setNeedsTags(true)
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password })
    setBusy(false)

    if (error || !data.session) setNeedsTags(false)
    if (error) {
      setMessage(error.message)
    } else if (!data.session) {
      // Email confirmation is on in Supabase: there's no session until they confirm.
      setMessage('Check your email to confirm your address, then sign in.')
    }
    // With a session, AuthContext switches to the tabs and the tags popup opens.
  }

  return (
    <AuthLayout>
      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor={brand.deepTeal}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={[styles.input, styles.inputGap]}
        placeholder="Password"
        placeholderTextColor={brand.deepTeal}
        autoComplete="new-password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />
      <TextInput
        style={[styles.input, styles.inputGap]}
        placeholder="Confirm password"
        placeholderTextColor={brand.deepTeal}
        autoComplete="new-password"
        secureTextEntry
        value={confirm}
        onChangeText={setConfirm}
        onSubmitEditing={register}
      />

      {!!message && <Text style={styles.message}>{message}</Text>}

      <Pressable
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        onPress={register}
        disabled={busy}
        accessibilityRole="button"
      >
        <Text style={styles.buttonText}>Create account</Text>
      </Pressable>

      <Link href="/sign-in" asChild>
        <Pressable
          style={({ pressed }) => [styles.linkButton, pressed && styles.pressed]}
          disabled={busy}
          accessibilityRole="button"
        >
          <Text style={styles.linkText}>Already have an account? Sign in</Text>
        </Pressable>
      </Link>
    </AuthLayout>
  )
}
