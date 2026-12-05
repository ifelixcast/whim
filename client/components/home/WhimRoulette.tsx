// "Can't decide?": tap Spin and the card shuffles through plans, slowing down until it lands on one.
// Landing on an Eventbrite event offers its page; landing on a squad lets you join it.
import { Image } from 'expo-image'
import { useEffect, useRef, useState } from 'react'
import { Animated, StyleSheet, Text, View } from 'react-native'
import { FeedEvent } from '../../lib/mockFeedEvents'
import { SQUADS } from '../../lib/mockHomeData'
import { homeColors, homeFonts } from '../../lib/theme'
import InkButton from './InkButton'
import SectionHeader, { HOME_PAD } from './SectionHeader'
import { openEventPage } from './SpotlightCarousel'

type Props = {
  stop?: { number: number; label: string }
  events: FeedEvent[]
  onToast: (message: string) => void
}

type Option = { kicker: string; title: string; photo?: number; imageUrl?: string; event?: FeedEvent }

export default function WhimRoulette({ stop, events, onToast }: Props) {
  const options: Option[] = [
    ...events.map((event) => ({ kicker: `Event · ${event.when}`, title: event.title, imageUrl: event.imageUrl, event })),
    ...SQUADS.map((squad) => ({ kicker: `Squad · with ${squad.host.name}`, title: squad.title, photo: squad.photo })),
  ]

  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<'idle' | 'spinning' | 'landed'>('idle')
  const [pop] = useState(() => new Animated.Value(1))
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  // Stop any pending ticks if the screen goes away mid-spin.
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  function spin() {
    if (phase === 'spinning' || options.length === 0) return
    setPhase('spinning')
    timers.current.forEach(clearTimeout)
    timers.current = []

    // 16 ticks, each a little slower, then land with a small bounce.
    const ticks = 16
    const landOn = Math.floor(Math.random() * options.length)
    let elapsed = 0
    for (let t = 1; t <= ticks; t++) {
      elapsed += 50 + t * t * 1.3
      const isLast = t === ticks
      const target = isLast ? landOn : (landOn + ticks - t) % options.length
      timers.current.push(
        setTimeout(() => {
          setIndex(target)
          if (isLast) {
            setPhase('landed')
            pop.setValue(0.92)
            Animated.spring(pop, { toValue: 1, friction: 5, tension: 160, useNativeDriver: true }).start()
          }
        }, elapsed)
      )
    }
  }

  function go(option: Option) {
    if (option.event) openEventPage(option.event)
    else onToast('You’re in. See you there.')
  }

  const current = options[index]
  const thumb = current?.photo ?? (current?.imageUrl ? { uri: current.imageUrl } : null)

  return (
    <View style={styles.section}>
      <SectionHeader title="Can’t decide?" subtitle="Spin and Whim picks your next plan." stop={stop} />
      <View style={styles.card}>

        <Animated.View style={[styles.slot, { transform: [{ scale: pop }] }]}>
          {phase === 'idle' || !current ? (
            <Text style={styles.slotHint}>spin it, we dare you</Text>
          ) : (
            <View style={styles.slotRow}>
              {thumb ? <Image source={thumb} style={styles.thumb} contentFit="cover" /> : null}
              <View style={styles.slotText}>
                <Text style={styles.slotKicker} numberOfLines={1}>
                  {current.kicker.toUpperCase()}
                </Text>
                <Text style={styles.slotTitle} numberOfLines={1}>
                  {current.title}
                </Text>
              </View>
            </View>
          )}
        </Animated.View>

        <View style={styles.buttons}>
          {phase === 'landed' && current ? (
            <>
              <InkButton label="Let’s go" onPress={() => go(current)} style={styles.button} block />
              <InkButton label="Spin again" variant="paper" onPress={spin} style={styles.button} block />
            </>
          ) : (
            <InkButton
              label={phase === 'spinning' ? 'Spinning…' : 'Spin'}
              onPress={spin}
              disabled={phase === 'spinning'}
              style={styles.button}
              block
            />
          )}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  section: { paddingTop: 40 },
  card: {
    marginHorizontal: HOME_PAD,
    backgroundColor: homeColors.butter,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: homeColors.ink,
    padding: 14,
  },
  slot: {
    minHeight: 68,
    borderRadius: 10,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: homeColors.ink,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: homeColors.paper,
    justifyContent: 'center',
  },
  slotHint: { color: homeColors.muted, fontFamily: homeFonts.hand, fontSize: 20, textAlign: 'center' },
  slotRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 46, height: 46, borderRadius: 8, backgroundColor: homeColors.mint },
  slotText: { flex: 1 },
  slotKicker: { color: homeColors.teal, fontFamily: homeFonts.label, fontSize: 10, letterSpacing: 0.6 },
  slotTitle: { color: homeColors.ink, fontFamily: homeFonts.bold, fontSize: 16, marginTop: 2 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 14 },
  button: { flex: 1 },
})
