// Friends: opened from the Friends row on the You tab.
// Search people by username and send a request, answer requests sent to you, and see your friends.
import { useCallback, useState } from 'react'
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { Image } from 'expo-image'
import { useFocusEffect } from 'expo-router'
import { Friendship, Profile } from '../../../shared/types'
import ScreenHeader from '../../components/ScreenHeader'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { fonts, youColors } from '../../lib/theme'

// The bits of a profile this screen shows.
type Person = Pick<Profile, 'id' | 'username' | 'name' | 'avatar_url'>
const PERSON_FIELDS = 'id, username, name, avatar_url'

export default function Friends() {
  const { session } = useAuth()
  const userId = session?.user.id
  const [rows, setRows] = useState<Friendship[]>([])
  const [people, setPeople] = useState<Record<string, Person>>({})
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Person[]>([])
  const [searched, setSearched] = useState(false)

  // Loads every friendship you're in, plus the profiles on the other side of them.
  const load = useCallback(async () => {
    if (!userId) return
    const { data, error } = await supabase
      .from('friendships')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) return Alert.alert('Could not load friends', error.message)
    const list = (data ?? []) as Friendship[]
    setRows(list)

    const ids = list.map((row) => (row.requester_id === userId ? row.addressee_id : row.requester_id))
    if (ids.length === 0) return setPeople({})
    const { data: profiles } = await supabase.from('profiles').select(PERSON_FIELDS).in('id', ids)
    setPeople(Object.fromEntries(((profiles ?? []) as Person[]).map((person) => [person.id, person])))
  }, [userId])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load])
  )

  // Finds people whose username contains the search text (not you).
  async function search() {
    const text = query.trim().replace(/^@/, '').replace(/[%_,()]/g, '')
    if (!text || !userId) return
    const { data, error } = await supabase
      .from('profiles')
      .select(PERSON_FIELDS)
      .ilike('username', `%${text}%`)
      .neq('id', userId)
      .limit(10)
    if (error) return Alert.alert('Search failed', error.message)
    setResults((data ?? []) as Person[])
    setSearched(true)
  }

  // Sends a request. If they already asked you, this accepts theirs instead.
  async function add(person: Person) {
    if (!userId) return
    const theirs = rows.find((row) => row.requester_id === person.id && row.status === 'pending')
    if (theirs) return accept(theirs)
    const { error } = await supabase.from('friendships').insert({ requester_id: userId, addressee_id: person.id })
    if (error) return Alert.alert('Could not send request', error.message)
    setPeople((current) => ({ ...current, [person.id]: person }))
    load()
  }

  async function accept(row: Friendship) {
    const { error } = await supabase.from('friendships').update({ status: 'accepted' }).eq('id', row.id)
    if (error) return Alert.alert('Could not accept', error.message)
    load()
  }

  // Declines a request, cancels one you sent, or unfriends.
  async function remove(row: Friendship) {
    const { error } = await supabase.from('friendships').delete().eq('id', row.id)
    if (error) return Alert.alert('Could not update', error.message)
    load()
  }

  // Confirms before unfriending.
  function confirmUnfriend(row: Friendship, person?: Person) {
    Alert.alert('Remove friend?', `Remove ${person?.name || person?.username || 'this person'} from your friends?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => remove(row) },
    ])
  }

  const otherId = (row: Friendship) => (row.requester_id === userId ? row.addressee_id : row.requester_id)
  const incoming = rows.filter((row) => row.status === 'pending' && row.addressee_id === userId)
  const sent = rows.filter((row) => row.status === 'pending' && row.requester_id === userId)
  const friends = rows.filter((row) => row.status === 'accepted')

  // What the button next to a search result says.
  function relation(personId: string) {
    const row = rows.find((r) => otherId(r) === personId)
    if (!row) return 'add'
    if (row.status === 'accepted') return 'friends'
    return row.requester_id === userId ? 'sent' : 'respond'
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ScreenHeader title="Friends" />

        <View style={styles.searchRow}>
          <TextInput
            style={styles.input}
            placeholder="Find people by username"
            placeholderTextColor={youColors.secondary}
            autoCapitalize="none"
            autoCorrect={false}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={search}
            returnKeyType="search"
          />
          <Pressable onPress={search} accessibilityRole="button" style={styles.searchButton}>
            <Text style={styles.searchButtonText}>Search</Text>
          </Pressable>
        </View>

        {searched ? (
          <Section title="Results">
            {results.length === 0 ? <Text style={styles.empty}>No one found with that username.</Text> : null}
            {results.map((person) => {
              const state = relation(person.id)
              return (
                <PersonRow key={person.id} person={person}>
                  {state === 'add' || state === 'respond' ? (
                    <Pill label={state === 'add' ? 'Add' : 'Accept'} onPress={() => add(person)} />
                  ) : (
                    <Text style={styles.status}>{state === 'friends' ? 'Friends' : 'Requested'}</Text>
                  )}
                </PersonRow>
              )
            })}
          </Section>
        ) : null}

        {incoming.length > 0 ? (
          <Section title={`Requests (${incoming.length})`}>
            {incoming.map((row) => (
              <PersonRow key={row.id} person={people[otherId(row)]}>
                <Pill label="Accept" onPress={() => accept(row)} />
                <Pill label="Decline" muted onPress={() => remove(row)} />
              </PersonRow>
            ))}
          </Section>
        ) : null}

        <Section title={`Friends (${friends.length})`}>
          {friends.length === 0 ? <Text style={styles.empty}>No friends yet. Search for someone above.</Text> : null}
          {friends.map((row) => (
            <PersonRow key={row.id} person={people[otherId(row)]}>
              <Pill label="Remove" muted onPress={() => confirmUnfriend(row, people[otherId(row)])} />
            </PersonRow>
          ))}
        </Section>

        {sent.length > 0 ? (
          <Section title="Sent">
            {sent.map((row) => (
              <PersonRow key={row.id} person={people[otherId(row)]}>
                <Pill label="Cancel" muted onPress={() => remove(row)} />
              </PersonRow>
            ))}
          </Section>
        ) : null}
      </ScrollView>
    </View>
  )
}

// A titled card.
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  )
}

// Photo, name and @username on the left, buttons on the right.
function PersonRow({ person, children }: { person?: Person; children: React.ReactNode }) {
  return (
    <View style={styles.personRow}>
      <View style={styles.avatar}>
        {person?.avatar_url ? <Image source={{ uri: person.avatar_url }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.personName} numberOfLines={1}>
          {person?.name || person?.username || 'Someone'}
        </Text>
        {person?.username ? (
          <Text style={styles.personHandle} numberOfLines={1}>
            @{person.username}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  )
}

function Pill({ label, onPress, muted }: { label: string; onPress: () => void; muted?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.pill, muted && styles.pillMuted, pressed && { opacity: 0.75 }]}
    >
      <Text style={[styles.pillText, muted && styles.pillTextMuted]}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: youColors.page },
  content: { paddingHorizontal: 18, paddingBottom: 40, gap: 16 },
  searchRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  input: {
    flex: 1,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: youColors.ring,
    fontFamily: fonts.interRegular,
    fontSize: 16,
    color: youColors.ink,
  },
  searchButton: { height: 48, paddingHorizontal: 18, borderRadius: 24, backgroundColor: youColors.ink, justifyContent: 'center' },
  searchButtonText: { fontFamily: fonts.interBold, fontSize: 14, color: '#FFFFFF' },
  card: { padding: 16, gap: 10, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.8)', borderWidth: 1, borderColor: '#FFFFFF' },
  sectionTitle: { fontFamily: fonts.spaceMonoBold, fontSize: 14, color: youColors.ink },
  empty: { fontFamily: fonts.interRegular, fontSize: 14, color: youColors.secondary },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 42, height: 42, borderRadius: 21, overflow: 'hidden', backgroundColor: youColors.ring },
  personName: { fontFamily: fonts.interBold, fontSize: 15, color: youColors.ink },
  personHandle: { fontFamily: fonts.interRegular, fontSize: 13, color: youColors.secondary },
  pill: { paddingHorizontal: 14, height: 34, borderRadius: 17, backgroundColor: youColors.ink, justifyContent: 'center' },
  pillMuted: { backgroundColor: 'transparent', borderWidth: 1, borderColor: youColors.ring },
  pillText: { fontFamily: fonts.interBold, fontSize: 13, color: '#FFFFFF' },
  pillTextMuted: { color: youColors.ink },
  status: { fontFamily: fonts.interRegular, fontSize: 13, color: youColors.secondary },
})
