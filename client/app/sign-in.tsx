// Sign-in screen: the first screen you see when logged out (from the Figma login design).
// "Sign In" logs in an existing account; "Create account" opens the register screen.
import { useState } from 'react'
import { Pressable, Text, TextInput } from 'react-native'
import { Link } from 'expo-router'
import { supabase } from '../lib/supabase'
import { brand } from '../lib/theme'
import AuthLayout, { authStyles as styles } from '../components/AuthLayout'

export default function SignIn() {
  // The typed email/password, an error message to show, and a flag that
  // disables the buttons while a request is running.
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  // Logs in with the typed email and password.
  async function signIn() {
    if (!email.trim() || !password) {
      setMessage('Enter your email and password first.')
      return
    }
    setMessage('')
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (error) setMessage(error.message)
    // On success, AuthContext gets the new session and the router switches to (tabs).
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
        autoComplete="password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={signIn}
      />

      {!!message && <Text style={styles.message}>{message}</Text>}

      <Pressable
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        onPress={signIn}
        disabled={busy}
        accessibilityRole="button"
      >
        <Text style={styles.buttonText}>Sign In</Text>
      </Pressable>

      {/* New users register on their own screen. */}
      <Link href="/create-account" asChild>
        <Pressable
          style={({ pressed }) => [styles.linkButton, pressed && styles.pressed]}
          disabled={busy}
          accessibilityRole="button"
        >
          <Text style={styles.linkText}>Create account</Text>
        </Pressable>
      </Link>
    </AuthLayout>
  )
}
