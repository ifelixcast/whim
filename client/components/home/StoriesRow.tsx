// "Whim highlights": a row of story circles from squads that met on Whim.
// The first circle starts a new whim; the rest open the full-screen StoryViewer.
// Circles you've already watched go from a green ring to a faint one.
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { HIGHLIGHTS } from '../../lib/mockHomeData'
import { homeFonts } from '../../lib/theme'
import { themed } from './useHomeTheme'
import { HOME_PAD } from './SectionHeader'
import StoryViewer from './StoryViewer'

const RING = 60
const PHOTO = 52

export default function StoriesRow() {
  const { styles, c } = useStyles()
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [seen, setSeen] = useState<Set<string>>(new Set())

  function markSeen(id: string) {
    setSeen((prev) => (prev.has(id) ? prev : new Set(prev).add(id)))
  }

  function open(index: number) {
    markSeen(HIGHLIGHTS[index].id)
    setOpenIndex(index)
  }

  return (
    <View style={styles.section}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {/* Start your own whim. */}
        <Pressable
          onPress={() => router.push('/create')}
          style={({ pressed }) => [styles.item, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Start a whim"
        >
          <View style={[styles.ring, styles.addRing]}>
            <Image
              source={require('../../assets/images/icons/plus.svg')}
              tintColor={c.ink}
              style={styles.addIcon}
            />
          </View>
          <Text style={styles.label} numberOfLines={1}>
            Your whim
          </Text>
        </Pressable>

        {HIGHLIGHTS.map((highlight, index) => {
          const watched = seen.has(highlight.id)
          return (
            <Pressable
              key={highlight.id}
              onPress={() => open(index)}
              style={({ pressed }) => [styles.item, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`${highlight.title} highlight`}
            >
              <View style={[styles.ring, watched ? styles.ringSeen : styles.ringNew]}>
                <Image source={highlight.slides[0]} style={styles.photo} contentFit="cover" />
              </View>
              <View style={styles.count}>
                <Text style={styles.countText}>{highlight.crew.length} WENT</Text>
              </View>
              <Text style={[styles.label, watched && styles.labelSeen]} numberOfLines={1}>
                {highlight.title}
              </Text>
            </Pressable>
          )
        })}
      </ScrollView>

      {openIndex !== null ? (
        <StoryViewer
          highlights={HIGHLIGHTS}
          startIndex={openIndex}
          onSeen={markSeen}
          onClose={() => setOpenIndex(null)}
        />
      ) : null}
    </View>
  )
}

const useStyles = themed((c) =>
  StyleSheet.create({
  section: { paddingTop: 12 },
  row: { paddingHorizontal: HOME_PAD - 2, gap: 10 },
  item: { width: RING + 6, alignItems: 'center' },
  pressed: { opacity: 0.7 },
  ring: {
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringNew: { borderWidth: 2.5, borderColor: c.sage },
  ringSeen: { borderWidth: 1.5, borderColor: c.line },
  photo: { width: PHOTO, height: PHOTO, borderRadius: PHOTO / 2 },
  addRing: { borderWidth: 1.5, borderColor: c.dashed, borderStyle: 'dashed', backgroundColor: c.paper },
  addIcon: { width: 20, height: 20 },
  count: {
    marginTop: -9,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: c.brown,
    borderWidth: 1.5,
    borderColor: c.page,
  },
  countText: { color: c.brownText, fontFamily: homeFonts.label, fontSize: 9, letterSpacing: 0.6 },
  label: {
    marginTop: 5,
    color: c.ink,
    fontFamily: homeFonts.semiBold,
    fontSize: 11,
    textAlign: 'center',
  },
  labelSeen: { color: c.muted },
})
)
