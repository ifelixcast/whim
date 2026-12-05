// "Whim highlights": a row of story circles from squads that met on Whim.
// The first circle starts a new whim; the rest open the full-screen StoryViewer.
// Circles you've already watched go from a coral ring to a faint one.
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { HIGHLIGHTS } from '../../lib/mockHomeData'
import { homeColors, homeFonts } from '../../lib/theme'
import SectionHeader, { HOME_PAD } from './SectionHeader'
import StoryViewer from './StoryViewer'

const RING = 74
const PHOTO = 64

export default function StoriesRow({ stop }: { stop?: { number: number; label: string } }) {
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
      <SectionHeader title="Whim highlights" subtitle="Strangers who turned into squads" stop={stop} />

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
              tintColor={homeColors.ink}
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

const styles = StyleSheet.create({
  section: { paddingTop: 24 },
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
  ringNew: { borderWidth: 2.5, borderColor: homeColors.coral },
  ringSeen: { borderWidth: 1.5, borderColor: homeColors.line },
  photo: { width: PHOTO, height: PHOTO, borderRadius: PHOTO / 2 },
  addRing: { borderWidth: 1.5, borderColor: homeColors.ink, borderStyle: 'dashed', backgroundColor: homeColors.paper },
  addIcon: { width: 22, height: 22 },
  count: {
    marginTop: -9,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 3,
    backgroundColor: homeColors.butter,
    borderWidth: 1,
    borderColor: homeColors.ink,
    transform: [{ rotate: '-3deg' }],
  },
  countText: { color: homeColors.ink, fontFamily: homeFonts.label, fontSize: 9, letterSpacing: 0.4 },
  label: {
    marginTop: 5,
    color: homeColors.ink,
    fontFamily: homeFonts.semiBold,
    fontSize: 12,
    textAlign: 'center',
  },
  labelSeen: { color: homeColors.muted },
})
