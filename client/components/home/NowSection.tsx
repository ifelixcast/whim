// "Happening now": one feed of everything you could do soon. Live whims people posted in the app
// (real, from Supabase) come first, then squads forming nearby (demo data). Mood tags filter both.
import { useState } from 'react'
import { LayoutAnimation, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { BuddyStatus } from '../../../shared/types'
import { SQUAD_MOODS, SQUADS, Squad } from '../../lib/mockHomeData'
import { homeColors, homeFonts } from '../../lib/theme'
import LiveWhimCard, { LiveWhim } from './LiveWhimCard'
import SectionHeader, { HOME_PAD } from './SectionHeader'
import SquadCard, { startsLabel } from './SquadCard'

type Props = {
  stop?: { number: number; label: string }
  whims: LiveWhim[]
  myStatus: Map<number, BuddyStatus>
  userId: string | undefined
  now: number
  onJoin: (eventId: number) => void
  onToast: (message: string) => void
}

export default function NowSection({ stop, whims, myStatus, userId, now, onJoin, onToast }: Props) {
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
      <SectionHeader title="Happening now" subtitle="Live whims and squads with spots left" stop={stop} />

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

      <View style={styles.list}>
        {shownWhims.map((whim) => (
          <LiveWhimCard
            key={`whim-${whim.id}`}
            whim={whim}
            status={myStatus.get(whim.id)}
            userId={userId}
            now={now}
            onJoin={onJoin}
          />
        ))}
        {shownSquads.map((squad) => (
          <SquadCard key={squad.id} squad={squad} joined={joined.has(squad.id)} onToggle={() => toggle(squad)} />
        ))}
        {shownWhims.length === 0 && shownSquads.length === 0 ? (
          <Text style={styles.empty}>Nothing in {mood.toLowerCase()} yet. Start one with the + button.</Text>
        ) : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  section: { paddingTop: 40 },
  chips: { paddingHorizontal: HOME_PAD, gap: 6, paddingBottom: 12 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: homeColors.line,
    backgroundColor: homeColors.paper,
  },
  chipActive: { backgroundColor: homeColors.ink, borderColor: homeColors.ink },
  chipText: { color: homeColors.ink, fontFamily: homeFonts.semiBold, fontSize: 13 },
  chipTextActive: { color: homeColors.butter },
  list: { paddingHorizontal: HOME_PAD, gap: 10 },
  empty: {
    paddingVertical: 24,
    color: homeColors.muted,
    fontFamily: homeFonts.hand,
    fontSize: 19,
    textAlign: 'center',
  },
})
