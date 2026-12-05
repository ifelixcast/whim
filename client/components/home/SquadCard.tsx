// One squad forming nearby: a small plan with a few open spots (demo data).
// Shows when it starts, who's in, a bar of filled spots, and a Join button.
import { Image } from 'expo-image'
import { StyleSheet, Text, View } from 'react-native'
import { Squad } from '../../lib/mockHomeData'
import { homeColors, homeFonts } from '../../lib/theme'
import AvatarStack from './AvatarStack'
import InkButton from './InkButton'

// "in 10 min", "in 1 hr 35 min".
export function startsLabel(minutes: number) {
  if (minutes < 60) return `in ${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest ? `in ${hours} hr ${rest} min` : `in ${hours} hr`
}

type Props = {
  squad: Squad
  joined: boolean
  onToggle: () => void
}

export default function SquadCard({ squad, joined, onToggle }: Props) {
  const filled = squad.crew.length + (joined ? 1 : 0)
  const left = squad.spots - filled
  const soon = squad.startsInMin <= 20

  return (
    <View style={[styles.card, joined && styles.cardIn]}>
      <View style={styles.top}>
        <Image source={squad.photo} style={styles.thumb} contentFit="cover" />
        <View style={styles.info}>
          <Text style={[styles.time, soon && styles.timeSoon]}>
            {soon ? '● ' : ''}
            {startsLabel(squad.startsInMin).toUpperCase()}
          </Text>
          <Text style={styles.title} numberOfLines={1}>
            {squad.title}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {squad.host.name} is hosting · {squad.where}
          </Text>
        </View>
      </View>

      {/* Spots bar: one segment per spot; yours is coral. */}
      <View style={styles.spots}>
        {Array.from({ length: squad.spots }, (_, i) => (
          <View
            key={i}
            style={[styles.spot, i < squad.crew.length && styles.spotFilled, joined && i === squad.crew.length && styles.spotYou]}
          />
        ))}
      </View>

      <View style={styles.bottom}>
        <AvatarStack people={squad.crew} size={24} max={4} />
        <Text style={styles.left}>{left <= 0 ? 'Full' : left === 1 ? '1 spot left' : `${left} spots left`}</Text>
        <InkButton
          label={joined ? 'You’re in' : 'Join'}
          variant={joined ? 'done' : 'primary'}
          size="sm"
          disabled={!joined && left <= 0}
          onPress={onToggle}
          accessibilityLabel={joined ? `Leave ${squad.title}` : `Join ${squad.title}`}
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: homeColors.paper,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1.5,
    borderColor: homeColors.line,
  },
  cardIn: { borderColor: homeColors.teal },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  thumb: { width: 50, height: 50, borderRadius: 10 },
  info: { flex: 1 },
  time: { color: homeColors.teal, fontFamily: homeFonts.label, fontSize: 11, letterSpacing: 0.6, fontVariant: ['tabular-nums'] },
  timeSoon: { color: homeColors.coral },
  title: { color: homeColors.ink, fontFamily: homeFonts.bold, fontSize: 15.5, marginTop: 1 },
  meta: { color: homeColors.muted, fontFamily: homeFonts.regular, fontSize: 12.5, marginTop: 1 },
  spots: { flexDirection: 'row', gap: 4, marginTop: 12 },
  spot: { flex: 1, height: 5, borderRadius: 1, backgroundColor: homeColors.line },
  spotFilled: { backgroundColor: homeColors.teal },
  spotYou: { backgroundColor: homeColors.coral },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  left: { flex: 1, color: homeColors.ink, fontFamily: homeFonts.semiBold, fontSize: 12.5 },
})
