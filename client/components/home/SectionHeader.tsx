// Title + subtitle above each Home section. `stop` is the section's number on the side dial
// ("02 — NOW"), so the page and the dial read as one thing.
import { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { homeColors, homeFonts } from '../../lib/theme'

export const HOME_PAD = 16 // side padding for everything in the Home content column

type Props = {
  title: string
  subtitle?: string
  stop?: { number: number; label: string }
  badge?: ReactNode // shown right after the title (e.g. a LIVE dot)
}

export default function SectionHeader({ title, subtitle, stop, badge }: Props) {
  return (
    <View style={styles.wrap}>
      {stop ? (
        <View style={styles.stopRow}>
          <Text style={styles.stopNumber}>{String(stop.number).padStart(2, '0')}</Text>
          <View style={styles.stopRule} />
          <Text style={styles.stopLabel}>{stop.label.toUpperCase()}</Text>
        </View>
      ) : null}
      <View style={styles.titleRow}>
        <Text style={styles.title}>{title}</Text>
        {badge}
      </View>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: HOME_PAD, marginBottom: 14 },
  stopRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 2 },
  stopNumber: { color: homeColors.coral, fontFamily: homeFonts.display, fontSize: 15, lineHeight: 19 },
  stopRule: { width: 14, height: 1.5, backgroundColor: homeColors.coral },
  stopLabel: { color: homeColors.teal, fontFamily: homeFonts.label, fontSize: 10.5, letterSpacing: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontFamily: homeFonts.display, fontSize: 25, lineHeight: 30, color: homeColors.ink },
  subtitle: { fontFamily: homeFonts.regular, fontSize: 14, color: homeColors.muted, marginTop: 2 },
})
