// Leaderboard tab: top 10 people by how many sidequests they went on
// (from the "sidequest_leaderboard" view in Supabase).
import { useCallback, useState } from 'react'
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native'
import { useFocusEffect } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { colors, space } from '../../lib/theme'

// One row of the view; profiles is the joined profile (name and username).
type Row = {
  profile_id: string
  rank: number
  sidequests_went_on: number
  profiles: { username: string | null; name: string | null } | null
}

export default function LeaderboardScreen() {
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Reload every time the tab comes into view.
  useFocusEffect(
    useCallback(() => {
      supabase
        .from('sidequest_leaderboard')
        .select('profile_id, rank, sidequests_went_on, profiles(username, name)')
        .order('sidequests_went_on', { ascending: false })
        .limit(10)
        .then(({ data, error }) => {
          setErrorMessage(error ? error.message : null)
          setRows((data ?? []) as unknown as Row[])
          setLoading(false)
        })
    }, []),
  )

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    )
  }

  if (errorMessage) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>Could not load the leaderboard: {errorMessage}</Text>
      </View>
    )
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={{ padding: space.md }}
      data={rows}
      keyExtractor={(row) => row.profile_id}
      ListEmptyComponent={<Text style={[styles.message, { textAlign: 'center' }]}>No one on the leaderboard yet.</Text>}
      renderItem={({ item, index }) => (
        <View style={styles.row}>
          <Text style={styles.rank}>{item.rank ?? index + 1}</Text>
          <Text style={styles.name} numberOfLines={1}>
            {item.profiles?.name || item.profiles?.username || 'Someone'}
          </Text>
          <Text style={styles.count}>{item.sidequests_went_on}</Text>
        </View>
      )}
    />
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.lg, backgroundColor: colors.background },
  message: { fontSize: 16, color: colors.muted },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: space.md,
    marginBottom: space.sm,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  rank: { width: 32, fontSize: 18, fontWeight: '700', color: colors.primary },
  name: { flex: 1, fontSize: 16, color: colors.text },
  count: { fontSize: 16, fontWeight: '600', color: colors.text },
})
