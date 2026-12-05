// A row of overlapping round photos, with a "+3" bubble when there are more people than fit.
import { Image } from 'expo-image'
import { StyleSheet, Text, View } from 'react-native'
import { Person } from '../../lib/mockHomeData'
import { homeFonts } from '../../lib/theme'
import { themed } from './useHomeTheme'

type Props = {
  people: Person[]
  size?: number
  max?: number // how many photos to show before "+N"
  ring?: string // border color, so the photos stand out from what's behind them
}

export default function AvatarStack({ people, size = 28, max = 4, ring }: Props) {
  const { styles, c } = useStyles()
  const shown = people.slice(0, max)
  const extra = people.length - shown.length
  const overlap = Math.round(size * 0.32)
  const circle = { width: size, height: size, borderRadius: size / 2, borderColor: ring ?? c.paper }

  return (
    <View style={styles.row}>
      {shown.map((person, i) => (
        <Image
          key={`${person.name}-${i}`}
          source={person.photo}
          style={[styles.avatar, circle, i > 0 && { marginLeft: -overlap }]}
          contentFit="cover"
          accessibilityLabel={person.name}
        />
      ))}
      {extra > 0 ? (
        <View style={[styles.avatar, styles.more, circle, { marginLeft: -overlap }]}>
          <Text style={[styles.moreText, { fontSize: Math.round(size * 0.36) }]}>+{extra}</Text>
        </View>
      ) : null}
    </View>
  )
}

const useStyles = themed((c) =>
  StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  avatar: { borderWidth: 2, backgroundColor: c.sage },
  more: { alignItems: 'center', justifyContent: 'center', backgroundColor: c.brown },
  moreText: { color: c.brownText, fontFamily: homeFonts.display },
})
)
