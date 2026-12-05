// "Happening now": one feed of everything you could do soon. Live whims people posted in the app
// (real, from Supabase) come first, then squads forming nearby (demo data). Mood tags filter both.
// Shown as a side-scrolling row of square cards.
import { useState } from 'react'
import { LayoutAnimation, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { BuddyStatus } from '../../../shared/types'
import { SQUAD_MOODS, SQUADS, Squad } from '../../lib/mockHomeData'
import { homeFonts } from '../../lib/theme'
import { themed } from './useHomeTheme'
import LiveWhimCard, { LiveWhim } from './LiveWhimCard'
import SectionHeader, { HOME_PAD, SQUARE } from './SectionHeader'
import SquadCard, { startsLabel } from './SquadCard'

const CARD_GAP = 12

type Props = {
  whims: LiveWhim[]
  myStatus: Map<number, BuddyStatus>
  userId: string | undefined
  now: number
  onJoin: (eventId: number) => void
  onToast: (message: string) => void
}

export default function NowSection({ whims, myStatus, userId, now, onJoin, onToast }: Props) {
  const { styles } = useStyles()
  const { width } = useWindowDimensions()
  const cardSize = Math.round(width * SQUARE)
  const [mood, setMood] = useState('All')
  const [joined, setJoined] = useState<Set<string>>(new Set())

  const shownWhims = mood === 'All' ? whims : whims.filter((whim) => whim.category === mood)
  const shownSquads = mood === 'All' ? SQUADS : SQUADS.filter((squad) => squad.category === mood)

  function pickMood(label: string) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)
    setMood(label)
  }

  function toggle(squad: Squad) {
    const isIn = joined.has(squad.id)
    setJoined((prev) => {
      const next = new Set(prev)
      if (isIn) next.delete(squad.id)
      else next.add(squad.id)
      return next
    })
    if (!isIn) onToast(`You’re in. ${squad.host.name} will see you ${startsLabel(squad.startsInMin)}.`)
  }

  return (
    <View style={styles.section}>
      <SectionHeader title="Happening now" />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {SQUAD_MOODS.map((label) => {
          const active = mood === label
          return (
            <Pressable
              key={label}
              onPress={() => pickMood(label)}
              style={[styles.chip, active && styles.chipActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
            </Pressable>
          )
        })}
      </ScrollView>

      {shownWhims.length === 0 && shownSquads.length === 0 ? (
        <Text style={styles.empty}>Nothing in {mood.toLowerCase()} yet. Start one with the + button.</Text>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={cardSize + CARD_GAP}
          decelerationRate="fast"
          contentContainerStyle={styles.list}
        >
          {shownWhims.map((whim) => (
            <LiveWhimCard
              key={`whim-${whim.id}`}
              size={cardSize}
              whim={whim}
              status={myStatus.get(whim.id)}
              userId={userId}
              now={now}
              onJoin={onJoin}
            />
          ))}
          {shownSquads.map((squad) => (
            <SquadCard
              key={squad.id}
              size={cardSize}
              squad={squad}
              joined={joined.has(squad.id)}
              onToggle={() => toggle(squad)}
            />
          ))}
        </ScrollView>
      )}
    </View>
  )
}

const useStyles = themed((c) =>
  StyleSheet.create({
  section: { paddingTop: 18 },
  chips: { paddingHorizontal: HOME_PAD, gap: 6, paddingBottom: 10 },
  // Same pills as the You tab's interests; the picked one turns brown.
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.paper,
  },
  chipActive: { backgroundColor: c.brown, borderColor: c.brown },
  chipText: { color: c.ink, fontFamily: homeFonts.medium, fontSize: 14 },
  chipTextActive: { color: c.brownText },
  // Vertical padding leaves room for the cards' shadows.
  list: { paddingHorizontal: HOME_PAD, paddingTop: 2, paddingBottom: 12, gap: CARD_GAP },
  empty: {
    paddingVertical: 24,
    color: c.muted,
    fontFamily: homeFonts.hand,
    fontSize: 19,
    textAlign: 'center',
  },
})
)
