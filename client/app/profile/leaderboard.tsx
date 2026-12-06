// Leaderboard: opened from the rank bubble on the You tab.
// Two boards, picked with the dropdown: "Friends" (you and your friends, ranked among each other,
// from the friends_leaderboard view) or "Everyone" (all users, from sidequest_leaderboard; top 10,
// plus your own row if you're further down). You're shown as "You", highlighted.
// Sidequests = activities you joined + activities you hosted, the same two numbers as on the
// You tab. All real data; the views are in server/supabase/leaderboard.sql.
import { ComponentRef, useCallback, useRef, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { BlurTargetView } from 'expo-blur'
import { useFocusEffect } from 'expo-router'
import { ProfileStats, SidequestLeaderboardRow } from '../../../shared/types'
import Frosted from '../../components/Frosted'
import GradientFill, { GradientFallback } from '../../components/GradientFill'
import ScreenHeader from '../../components/ScreenHeader'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { fonts, youColors } from '../../lib/theme'

// Same gradient as the You tab's bottom bubble.
const GRADIENT = {
  css: [
    'radial-gradient(70% 45% at 90% 0%, #A7BCCB, transparent 70%)',
    'radial-gradient(70% 45% at 0% 35%, #7FA66A, transparent 70%)',
    'radial-gradient(70% 45% at 100% 80%, #8FB07E, transparent 70%)',
    'radial-gradient(70% 40% at 10% 100%, #B4C8D6, transparent 70%)',
    'linear-gradient(180deg, #9DBA8C, #A3BE8E 55%, #B3C8C6)',
  ].join(', '),
  fallback: { colors: ['#9DBA8C', '#A3BE8E', '#B3C8C6'], locations: [0, 0.55, 1] } as GradientFallback,
}

type Scope = 'friends' | 'everyone'
const SCOPE_LABEL: Record<Scope, string> = { friends: 'Friends', everyone: 'Everyone' }

export default function Leaderboard() {
  const { session } = useAuth()
  const userId = session?.user.id
  // The content the frosted card blurs on Android.
  const blurTarget = useRef<ComponentRef<typeof View>>(null)
  const [leaderboard, setLeaderboard] = useState<SidequestLeaderboardRow[]>([])
  const [stats, setStats] = useState<ProfileStats | null>(null)

  // Which board is showing, and whether the dropdown menu is open.
  const [scope, setScope] = useState<Scope>('friends')
  const [menuOpen, setMenuOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Your own row on the "Everyone" board when you're outside the top 10.
  const [yourEveryoneRow, setYourEveryoneRow] = useState<SidequestLeaderboardRow | null>(null)

  // Loads the picked board (reloads when you switch or come back to this screen), plus your own counts.
  useFocusEffect(
    useCallback(() => {
      if (!userId) return
      let stale = false
      setLoaded(false)
      const board =
        scope === 'friends'
          ? supabase.from('friends_leaderboard').select('*').order('rank').order('profile_id').limit(50)
          : supabase.from('sidequest_leaderboard').select('*').order('rank').order('profile_id').limit(10)
      Promise.all([
        board,
        supabase.from('profile_stats').select('*').eq('id', userId).single(),
        scope === 'everyone'
          ? supabase.from('sidequest_leaderboard').select('*').eq('profile_id', userId).maybeSingle()
          : Promise.resolve({ data: null }),
      ]).then(([rows, mine, you]) => {
        if (stale) return // you switched boards while this was loading
        setLeaderboard((rows.data ?? []) as SidequestLeaderboardRow[])
        setStats(mine.data)
        setYourEveryoneRow((you.data as SidequestLeaderboardRow | null) ?? null)
        setLoaded(true)
      })
      return () => {
        stale = true
      }
    }, [userId, scope])
  )

  // Sidequests = activities joined + activities hosted (your own counts, same as the You tab).
  const sidequests = (stats?.events_attended ?? 0) + (stats?.events_hosted ?? 0)
  const yourRow = leaderboard.find((entry) => entry.profile_id === userId) ?? yourEveryoneRow
  const youInList = leaderboard.some((entry) => entry.profile_id === userId)

  function pick(next: Scope) {
    setMenuOpen(false)
    if (next !== scope) setScope(next)
  }

  return (
    <View style={styles.screen}>
      <BlurTargetView ref={blurTarget} style={styles.screen}>
        <GradientFill css={GRADIENT.css} fallback={GRADIENT.fallback} />
        <ScrollView contentContainerStyle={styles.content}>
          <ScreenHeader title="Leaderboard" />

          {/* Dropdown: pick which board to show. */}
          <View style={styles.dropdown}>
            <Pressable
              onPress={() => setMenuOpen((open) => !open)}
              accessibilityRole="button"
              accessibilityLabel={`Showing ${SCOPE_LABEL[scope]}. Change leaderboard`}
              accessibilityState={{ expanded: menuOpen }}
              style={styles.dropdownButton}
            >
              <Text style={styles.dropdownText}>{SCOPE_LABEL[scope]}</Text>
              <Text style={styles.dropdownText}>{menuOpen ? '▴' : '▾'}</Text>
            </Pressable>
            {menuOpen ? (
              <View style={styles.dropdownMenu}>
                {(['friends', 'everyone'] as Scope[]).map((option) => (
                  <Pressable
                    key={option}
                    onPress={() => pick(option)}
                    accessibilityRole="menuitem"
                    accessibilityState={{ selected: option === scope }}
                    style={styles.dropdownItem}
                  >
                    <Text style={[styles.dropdownText, option === scope && styles.dropdownTextOn]}>{SCOPE_LABEL[option]}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>

          <Frosted radius={20} blurTarget={blurTarget} style={styles.card}>
            <View style={styles.yourRank}>
              <Text style={styles.yourRankLabel}>{scope === 'friends' ? 'Your rank among friends' : 'Your rank'}</Text>
              <Text style={styles.yourRankValue}>{yourRow ? `#${yourRow.rank}` : 'Unranked'}</Text>
              <Text style={styles.yourRankCount}>{`${sidequests} ${sidequests === 1 ? 'sidequest' : 'sidequests'}`}</Text>
            </View>

            {leaderboard.map((entry) => (
              <Row key={entry.profile_id} entry={entry} isYou={entry.profile_id === userId} />
            ))}

            {/* Everyone board: your row under the top 10 when you're not in it. */}
            {scope === 'everyone' && yourEveryoneRow && !youInList ? (
              <>
                <Text style={styles.gap}>···</Text>
                <Row entry={yourEveryoneRow} isYou />
              </>
            ) : null}

            {loaded && scope === 'friends' && leaderboard.length <= 1 ? (
              <Text style={styles.empty}>Add friends from the You tab to compete with them.</Text>
            ) : null}
            {loaded && scope === 'everyone' && leaderboard.length === 0 ? (
              <Text style={styles.empty}>No one is ranked yet. Join or host an activity to get on the board.</Text>
            ) : null}
          </Frosted>
        </ScrollView>
      </BlurTargetView>
    </View>
  )
}

// One leaderboard line. Your own is labelled "You" and highlighted.
function Row({ entry, isYou }: { entry: SidequestLeaderboardRow; isYou: boolean }) {
  const displayName = entry.username ? `@${entry.username}` : entry.name || 'Unknown user'
  return (
    <View
      style={[styles.row, isYou && styles.rowYou]}
      accessible
      accessibilityLabel={`Rank ${entry.rank}, ${isYou ? 'you' : displayName}, ${entry.sidequests_went_on} sidequests`}
    >
      <Text style={styles.rank}>#{entry.rank}</Text>
      <Text style={styles.name} numberOfLines={1}>
        {isYou ? 'You' : displayName}
      </Text>
      <Text style={styles.count}>{entry.sidequests_went_on}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  gap: { textAlign: 'center', fontFamily: fonts.interBold, fontSize: 16, color: youColors.secondary },
  dropdown: { alignSelf: 'flex-start', zIndex: 10 },
  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  dropdownMenu: {
    position: 'absolute',
    top: 46,
    left: 0,
    minWidth: 140,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  dropdownItem: { paddingHorizontal: 16, paddingVertical: 11 },
  dropdownText: { fontFamily: fonts.interRegular, fontSize: 15, color: youColors.ink },
  dropdownTextOn: { fontFamily: fonts.interBold },
  empty: { fontFamily: fonts.interRegular, fontSize: 14, color: youColors.secondary, paddingVertical: 8 },
  screen: { flex: 1, backgroundColor: youColors.page },
  content: { paddingHorizontal: 18, paddingBottom: 40, gap: 22 },
  card: { padding: 16, gap: 8 },
  // Your rank, highlighted in green above the list.
  yourRank: {
    marginBottom: 4,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: youColors.ring,
    backgroundColor: '#F2FAF0',
  },
  yourRankLabel: { fontFamily: fonts.interRegular, fontSize: 12, color: youColors.secondary },
  yourRankValue: { fontFamily: fonts.interBold, fontSize: 22, color: youColors.ink },
  yourRankCount: { fontFamily: fonts.interRegular, fontSize: 13, color: youColors.ink },
  // One row of the top 5; yours gets the same green highlight.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  rowYou: { borderWidth: 1, borderColor: youColors.ring, backgroundColor: '#F2FAF0' },
  rank: { width: 32, fontFamily: fonts.spaceMonoBold, fontSize: 14, color: youColors.ink },
  name: { flex: 1, marginHorizontal: 8, fontFamily: fonts.interMedium, fontSize: 14, color: youColors.ink },
  count: { fontFamily: fonts.interBold, fontSize: 16, color: youColors.ink },
})
