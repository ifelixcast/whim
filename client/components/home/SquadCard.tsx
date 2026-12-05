// One squad forming nearby: a small plan with a few open spots (demo data).
// A square photo card: when it starts, what and where, a bar of filled spots, who's in, and Join.
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet, Text, View } from 'react-native'
import { Squad } from '../../lib/mockHomeData'
import { homeFonts } from '../../lib/theme'
import { themed } from './useHomeTheme'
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
  size: number // width and height of the square
  squad: Squad
  joined: boolean
  onToggle: () => void
}

export default function SquadCard({ size, squad, joined, onToggle }: Props) {
  const { styles, c } = useStyles()
  const filled = squad.crew.length + (joined ? 1 : 0)
  const left = squad.spots - filled
  const soon = squad.startsInMin <= 20

  return (
    <View style={[styles.card, joined && styles.cardIn, { width: size, height: size }]}>
      <Image source={squad.photo} style={StyleSheet.absoluteFill} contentFit="cover" />
      {/* Darkens the bottom of the photo so the text stays readable. */}
      <LinearGradient
        colors={['rgba(28,36,32,0)', 'rgba(28,36,32,0.6)', 'rgba(28,36,32,0.94)']}
        locations={[0.1, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.topRow}>
        <View style={styles.timePill}>
          <Text style={[styles.time, soon && styles.timeSoon]}>
            {soon ? '● ' : ''}
            {startsLabel(squad.startsInMin).toUpperCase()}
          </Text>
        </View>
      </View>

      <View>
        <Text style={styles.title} numberOfLines={2}>
          {squad.title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {squad.host.name} is hosting · {squad.where}
        </Text>

        {/* Spots bar: one segment per spot; yours is cream. */}
        <View style={styles.spots}>
          {Array.from({ length: squad.spots }, (_, i) => (
            <View
              key={i}
              style={[styles.spot, i < squad.crew.length && styles.spotFilled, joined && i === squad.crew.length && styles.spotYou]}
            />
          ))}
        </View>

        <View style={styles.bottom}>
          <View style={styles.crew}>
            <AvatarStack people={squad.crew} size={22} max={3} ring={c.paper} />
            <Text style={styles.left} numberOfLines={1}>
              {left <= 0 ? 'Full' : left === 1 ? '1 left' : `${left} left`}
            </Text>
          </View>
          <InkButton
            label={joined ? 'You’re in' : 'Join'}
            variant={joined ? 'done' : 'secondary'}
            size="sm"
            disabled={!joined && left <= 0}
            onPress={onToggle}
            accessibilityLabel={joined ? `Leave ${squad.title}` : `Join ${squad.title}`}
          />
        </View>
      </View>
    </View>
  )
}

const useStyles = themed((c) =>
  StyleSheet.create({
  card: {
    borderRadius: 20,
    overflow: 'hidden',
    padding: 14,
    justifyContent: 'space-between',
    backgroundColor: c.sage, // while the photo loads
  },
  cardIn: { borderWidth: 2, borderColor: c.sage },
  topRow: { flexDirection: 'row' },
  // A frosted-looking pill, like the event cards' "want a crew" sticker.
  timePill: {
    backgroundColor: c.frosted,
    borderWidth: 1,
    borderColor: c.frostedBorder,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  time: { color: c.green, fontFamily: homeFonts.label, fontSize: 10.5, letterSpacing: 1 },
  timeSoon: { color: c.coral },
  title: { color: '#FFFFFF', fontFamily: homeFonts.display, fontSize: 17, lineHeight: 22 },
  meta: { color: 'rgba(255,255,255,0.85)', fontFamily: homeFonts.regular, fontSize: 12.5, marginTop: 3 },
  spots: { flexDirection: 'row', gap: 4, marginTop: 10 },
  spot: { flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)' },
  spotFilled: { backgroundColor: c.sage },
  spotYou: { backgroundColor: c.brownText },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 10 },
  crew: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  left: { color: '#FFFFFF', fontFamily: homeFonts.semiBold, fontSize: 12, flexShrink: 1 },
})
)
