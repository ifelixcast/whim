// Chat with one friend. Opened from the Inbox tab. New messages from them show up live
// (Supabase Realtime); opening the chat marks their messages as read.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Message, Profile } from '../../../shared/types'
import ScreenHeader from '../../components/ScreenHeader'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { fonts, youColors } from '../../lib/theme'

export default function Chat() {
  const { friendId } = useLocalSearchParams<{ friendId: string }>()
  const { session } = useAuth()
  const userId = session?.user.id
  const insets = useSafeAreaInsets()
  const [friend, setFriend] = useState<Pick<Profile, 'name' | 'username'> | null>(null)
  // Newest first, because the list is inverted (the newest message sits at the bottom).
  const [messages, setMessages] = useState<Message[]>([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const listRef = useRef<FlatList<Message>>(null)

  // Tells Supabase everything they sent has been read.
  const markRead = useCallback(() => {
    if (friendId) supabase.rpc('mark_read', { p_friend_id: friendId }).then(() => {})
  }, [friendId])

  // Adds a message unless it's already in the list (a send and its realtime echo can both arrive).
  const addMessage = useCallback((message: Message) => {
    setMessages((current) => (current.some((m) => m.id === message.id) ? current : [message, ...current]))
  }, [])

  useEffect(() => {
    if (!userId || !friendId) return

    supabase.from('profiles').select('name, username').eq('id', friendId).single().then(({ data }) => setFriend(data))

    // The conversation, newest 100 messages (RLS means only yours come back).
    supabase
      .from('direct_messages')
      .select('*')
      .or(`and(sender_id.eq.${userId},recipient_id.eq.${friendId}),and(sender_id.eq.${friendId},recipient_id.eq.${userId})`)
      .order('created_at', { ascending: false })
      .limit(100)
      .then(({ data, error }) => {
        if (error) return Alert.alert('Could not load messages', error.message)
        setMessages((data ?? []) as Message[])
        markRead()
      })

    // Live: messages sent to you; keep only ones from this friend.
    const channel = supabase
      .channel(`chat-${userId}-${friendId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'direct_messages', filter: `recipient_id=eq.${userId}` },
        (payload) => {
          const message = payload.new as Message
          if (message.sender_id !== friendId) return
          addMessage(message)
          markRead()
        }
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, friendId, addMessage, markRead])

  async function send() {
    const body = text.trim()
    if (!body || !userId || !friendId || sending) return
    setSending(true)
    const { data, error } = await supabase
      .from('direct_messages')
      .insert({ sender_id: userId, recipient_id: friendId, body })
      .select()
      .single()
    setSending(false)
    if (error) return Alert.alert('Could not send', error.message)
    setText('')
    addMessage(data as Message)
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <ScreenHeader title={friend?.name || friend?.username || 'Chat'} />
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        inverted
        keyExtractor={(m) => String(m.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No messages yet. Say hi!</Text>}
        renderItem={({ item }) => {
          const mine = item.sender_id === userId
          return (
            <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
              <Text style={[styles.bubbleText, mine && styles.mineText]}>{item.body}</Text>
            </View>
          )
        }}
      />

      <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <TextInput
          style={styles.input}
          placeholder="Message"
          placeholderTextColor={youColors.secondary}
          value={text}
          onChangeText={setText}
          multiline
          maxLength={1000}
        />
        <Pressable
          onPress={send}
          disabled={sending || !text.trim()}
          accessibilityRole="button"
          accessibilityLabel="Send"
          style={[styles.send, (!text.trim() || sending) && { opacity: 0.4 }]}
        >
          <Text style={styles.sendText}>Send</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: youColors.page },
  header: { paddingHorizontal: 18 },
  list: { paddingHorizontal: 18, paddingVertical: 12, gap: 6 },
  // An inverted list flips its contents, so the empty text is flipped back.
  empty: { textAlign: 'center', color: youColors.secondary, fontFamily: fonts.interRegular, fontSize: 14, transform: [{ scaleY: -1 }] },
  bubble: { maxWidth: '78%', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18 },
  mine: { alignSelf: 'flex-end', backgroundColor: youColors.ink, borderBottomRightRadius: 6 },
  theirs: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderBottomLeftRadius: 6 },
  bubbleText: { fontFamily: fonts.interRegular, fontSize: 15, color: youColors.ink },
  mineText: { color: '#FFFFFF' },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 8 },
  input: {
    flex: 1,
    maxHeight: 110,
    minHeight: 44,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: youColors.ring,
    fontFamily: fonts.interRegular,
    fontSize: 15,
    color: youColors.ink,
  },
  send: { height: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: youColors.ink, justifyContent: 'center' },
  sendText: { fontFamily: fonts.interBold, fontSize: 14, color: '#FFFFFF' },
})
