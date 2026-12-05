// Inbox tab: your friends, newest conversation first, with the last message and an unread dot.
// Tap a friend to open the chat (app/chat/[friendId].tsx). Add friends from the You tab.
import { useCallback, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { router, useFocusEffect } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Friendship, Message, Profile } from '../../../shared/types'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { fonts, youColors } from '../../lib/theme'

type Person = Pick<Profile, 'id' | 'username' | 'name' | 'avatar_url'>
// One line in the list: a friend, their latest message with you, and how many you haven't read.
type Conversation = { friend: Person; last: Message | null; unread: number }

export default function InboxScreen() {
  const { session } = useAuth()
  const userId = session?.user.id
  const insets = useSafeAreaInsets()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loaded, setLoaded] = useState(false)

  // Loads your friends and your recent messages, then pairs them up.
  const load = useCallback(async () => {
    if (!userId) return
    const { data: friendships } = await supabase.from('friendships').select('*').eq('status', 'accepted')
    const friendIds = ((friendships ?? []) as Friendship[]).map((row) =>
      row.requester_id === userId ? row.addressee_id : row.requester_id
    )
    if (friendIds.length === 0) {
      setConversations([])
      return setLoaded(true)
    }
    const [{ data: profiles }, { data: messages }] = await Promise.all([
      supabase.from('profiles').select('id, username, name, avatar_url').in('id', friendIds),
      supabase.from('direct_messages').select('*').order('created_at', { ascending: false }).limit(500),
    ])

    const list = ((profiles ?? []) as Person[]).map((friend) => {
      const mine = ((messages ?? []) as Message[]).filter((m) => m.sender_id === friend.id || m.recipient_id === friend.id)
      return {
        friend,
        last: mine[0] ?? null, // messages are newest first
        unread: mine.filter((m) => m.recipient_id === userId && !m.read_at).length,
      }
    })
    // Conversations with messages first (newest on top), then friends you haven't messaged.
    list.sort((a, b) => (b.last?.created_at ?? '').localeCompare(a.last?.created_at ?? ''))
    setConversations(list)
    setLoaded(true)
  }, [userId])

  // Reload whenever the tab comes into view (e.g. after reading a chat).
  useFocusEffect(
    useCallback(() => {
      load()
    }, [load])
  )

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: 120 + insets.bottom }]}>
        <Text style={styles.title} accessibilityRole="header">
          Inbox
        </Text>

        {loaded && conversations.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No friends to message yet</Text>
            <Text style={styles.emptyText}>Add friends from the You tab, then message them here.</Text>
            <Pressable onPress={() => router.push('/profile/friends')} accessibilityRole="button" style={styles.emptyButton}>
              <Text style={styles.emptyButtonText}>Find friends</Text>
            </Pressable>
          </View>
        ) : null}

        {conversations.map(({ friend, last, unread }) => (
          <Pressable
            key={friend.id}
            onPress={() => router.push({ pathname: '/chat/[friendId]', params: { friendId: friend.id } })}
            accessibilityRole="button"
            accessibilityLabel={`Chat with ${friend.name || friend.username}${unread ? `, ${unread} unread` : ''}`}
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.75 }]}
          >
            <View style={styles.avatar}>
              {friend.avatar_url ? <Image source={{ uri: friend.avatar_url }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name} numberOfLines={1}>
                {friend.name || friend.username || 'Someone'}
              </Text>
              <Text style={[styles.preview, unread > 0 && styles.previewUnread]} numberOfLines={1}>
                {last ? `${last.sender_id === userId ? 'You: ' : ''}${last.body}` : 'Say hi 👋'}
              </Text>
            </View>
            {unread > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unread > 9 ? '9+' : unread}</Text>
              </View>
            ) : null}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: youColors.page },
  content: { paddingHorizontal: 18, gap: 10 },
  title: { fontFamily: fonts.fraunces, fontSize: 32, color: youColors.ink, marginBottom: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  avatar: { width: 48, height: 48, borderRadius: 24, overflow: 'hidden', backgroundColor: youColors.ring },
  name: { fontFamily: fonts.interBold, fontSize: 16, color: youColors.ink },
  preview: { fontFamily: fonts.interRegular, fontSize: 14, color: youColors.secondary, marginTop: 2 },
  previewUnread: { fontFamily: fonts.interBold, color: youColors.ink },
  badge: { minWidth: 24, height: 24, paddingHorizontal: 6, borderRadius: 12, backgroundColor: youColors.ink, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: fonts.interBold, fontSize: 12, color: '#FFFFFF' },
  emptyCard: { padding: 20, gap: 8, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.8)', alignItems: 'flex-start' },
  emptyTitle: { fontFamily: fonts.interBold, fontSize: 17, color: youColors.ink },
  emptyText: { fontFamily: fonts.interRegular, fontSize: 14, color: youColors.secondary },
  emptyButton: { marginTop: 6, paddingHorizontal: 16, height: 38, borderRadius: 19, backgroundColor: youColors.ink, justifyContent: 'center' },
  emptyButtonText: { fontFamily: fonts.interBold, fontSize: 14, color: '#FFFFFF' },
})
