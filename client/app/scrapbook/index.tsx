// Scrapbook: a page for every activity you joined or hosted, newest first.
// The "New scrapbook" tile lets you pick an activity without a page and start one.
// Tap a page to open the editor; long-press a page you've made to delete it.
import { useCallback, useState } from 'react'
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { router, useFocusEffect } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import PageCanvas from '../../components/scrapbook/PageCanvas'
import { EventPickerSheet } from '../../components/scrapbook/Sheets'
import {
  createScrapbookPage,
  deleteScrapbookPage,
  loadScrapbookEntries,
  pageDateLabel,
  photoPaths,
  PAGE,
  ScrapbookEntry,
  signedPhotoUrls,
} from '../../lib/scrapbook'
import { fonts, profileColors, scrapbookColors } from '../../lib/theme'

const GAP = 14
const SIDE = 16
// Stands in for the "New scrapbook" tile, which comes first in the grid.
const NEW_TILE = 'new'

function openPage(eventId: number) {
  router.push({ pathname: '/scrapbook/[eventId]', params: { eventId: String(eventId) } })
}

export default function Scrapbook() {
  const { session } = useAuth()
  const userId = session?.user.id
  const { width } = useWindowDimensions()
  const tileWidth = (width - SIDE * 2 - GAP) / 2

  // Every activity you went to; `started` ones have a page you've made.
  const [entries, setEntries] = useState<ScrapbookEntry[]>([])
  const [username, setUsername] = useState<string | null>(null)
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [creating, setCreating] = useState(false)

  const load = useCallback(async () => {
    if (!userId) return
    const { data: me } = await supabase.from('profiles').select('username').eq('id', userId).single()
    setUsername(me?.username ?? null)

    const list = await loadScrapbookEntries(userId)
    setEntries(list)
    setPhotoUrls(await signedPhotoUrls(list.filter((entry) => entry.started).flatMap((entry) => photoPaths(entry.items))))
    setLoading(false)
  }, [userId])

  // Reload when you come back from editing a page, so the previews update.
  useFocusEffect(
    useCallback(() => {
      load()
    }, [load])
  )

  // What the grid shows: every activity, minus pages you deleted.
  const shown = entries.filter((entry) => !entry.deleted)
  // Activities you could still make a page for (including deleted ones).
  const available = entries.filter((entry) => !entry.started)

  // Makes the page for the picked activity, then opens it.
  async function startPage(entry: ScrapbookEntry) {
    if (!userId || creating) return
    setCreating(true)
    const { error } = await createScrapbookPage(userId, entry.eventId, entry.title)
    setCreating(false)
    if (error) {
      Alert.alert('Could not create scrapbook', error.message)
      return
    }
    setPickerOpen(false)
    openPage(entry.eventId)
  }

  // The × on a page (or a long-press): asks first, then deletes it and its photos.
  function confirmDelete(entry: ScrapbookEntry) {
    if (!userId) return
    Alert.alert(
      'Delete this page?',
      entry.started
        ? `Your photos, notes and scraps for "${entry.title}" will be removed. This can't be undone.`
        : `"${entry.title}" will be removed from your scrapbook. You can make it again with New scrapbook.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const { error } = await deleteScrapbookPage(userId, entry.eventId, entry.items)
            // It's already hidden on this phone; say so if the database didn't take the change.
            if (error) Alert.alert('Deleted on this phone only', `It couldn’t be saved to your account: ${error.message}`)
            load()
          },
        },
      ]
    )
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={scrapbookColors.selection} />
      </View>
    )
  }

  return (
    <>
      <FlatList
        style={styles.screen}
        // The header floats over the screen; this starts the list below it, so the intro isn't hidden.
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <Text style={styles.intro}>
            A page for every activity you&apos;ve been to. Add photos, notes and scraps to remember it.
            Tap × on a page to delete it.
          </Text>
        }
        data={[NEW_TILE, ...shown]}
        keyExtractor={(item) => (typeof item === 'string' ? item : String(item.eventId))}
        numColumns={2}
        columnWrapperStyle={{ gap: GAP }}
        renderItem={({ item }) =>
          typeof item === 'string' ? (
            <Pressable
              onPress={() => setPickerOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Create new scrapbook"
              style={({ pressed }) => [styles.tile, { width: tileWidth }, pressed && styles.pressed]}
            >
              <View style={[styles.newPage, { height: (tileWidth * PAGE.height) / PAGE.width }]}>
                <Text style={styles.newPlus}>+</Text>
                <Text style={styles.newLabel}>New scrapbook</Text>
              </View>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => openPage(item.eventId)}
              onLongPress={() => confirmDelete(item)}
              accessibilityRole="button"
              accessibilityLabel={`Open the page for ${item.title}`}
              accessibilityHint="Long-press to delete this page"
              style={({ pressed }) => [styles.tile, { width: tileWidth }, pressed && styles.pressed]}
            >
              <View style={styles.pageShadow}>
                <PageCanvas
                  paper={item.paper}
                  items={item.items}
                  width={tileWidth}
                  header={[pageDateLabel(item.startsAt), 'WHIM SCRAPBOOK', username ? `@${username}` : '@you']}
                  photoUrls={photoUrls}
                />
                {/* Delete this page. */}
                <Pressable
                  onPress={() => confirmDelete(item)}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete the page for ${item.title}`}
                  style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}
                >
                  <Text style={styles.deleteIcon}>×</Text>
                </Pressable>
              </View>
              <Text style={styles.tileTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.tileMeta}>
                {item.hosted ? 'You hosted' : 'You went'}
                {item.started ? '' : ', page not started'}
              </Text>
            </Pressable>
          )
        }
      />

      <EventPickerSheet
        visible={pickerOpen}
        events={available.map((entry) => ({
          key: String(entry.eventId),
          title: entry.title,
          meta: `${pageDateLabel(entry.startsAt)} · ${entry.hosted ? 'You hosted' : 'You went'}`,
        }))}
        busy={creating}
        emptyText={
          entries.length === 0
            ? 'Join or host an activity first, then you can make a page for it.'
            : 'Every activity you’ve been to already has a page.'
        }
        onPick={(key) => {
          const entry = available.find((candidate) => String(candidate.eventId) === key)
          if (entry) startPage(entry)
        }}
        onClose={() => setPickerOpen(false)}
      />
    </>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: scrapbookColors.desk },
  content: { padding: SIDE, gap: GAP + 6 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: scrapbookColors.desk },
  intro: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 21,
    color: profileColors.slate,
    marginBottom: 4,
  },
  // One page preview with its title underneath.
  tile: { gap: 4 },
  pageShadow: { borderRadius: 3, overflow: 'hidden', boxShadow: '0px 6px 14px -8px rgba(22, 38, 46, 0.6)', marginBottom: 4 },
  tileTitle: { fontFamily: fonts.semiBold, fontSize: 15, color: profileColors.ink },
  tileMeta: { fontFamily: fonts.regular, fontSize: 12, color: profileColors.slate },
  // The "New scrapbook" tile: an empty dashed page with a +.
  newPage: {
    borderRadius: 3,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: profileColors.slate,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  newPlus: { fontFamily: fonts.bold, fontSize: 40, lineHeight: 44, color: scrapbookColors.selection },
  newLabel: { fontFamily: fonts.semiBold, fontSize: 15, color: profileColors.ink },
  pressed: { opacity: 0.7 },
  // Round × in the top-right corner of each page preview.
  deleteButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(22, 38, 46, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteIcon: { color: '#FFFFFF', fontSize: 20, lineHeight: 22, fontFamily: fonts.bold },
})
