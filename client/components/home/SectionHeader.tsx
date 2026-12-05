// Title above each Home section, with an optional badge after it (e.g. a LIVE dot).
import { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { homeFonts } from '../../lib/theme'
import { themed } from './useHomeTheme'

export const HOME_PAD = 16 // side padding for everything in the Home content column
export const SQUARE = 0.56 // square carousel cards (Happening now, Big plans): this share of the screen width

type Props = {
  title: string
  badge?: ReactNode // shown right after the title
}

export default function SectionHeader({ title, badge }: Props) {
  const { styles } = useStyles()
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      {badge}
    </View>
  )
}

const useStyles = themed((c) =>
  StyleSheet.create({
  wrap: { paddingHorizontal: HOME_PAD, marginBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontFamily: homeFonts.display, fontSize: 20, lineHeight: 26, color: c.ink },
})
)
