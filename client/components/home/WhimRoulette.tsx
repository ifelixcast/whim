// "Can't decide?": tap Spin and the card shuffles through plans, slowing down until it lands on one.
// Landing on an Eventbrite event offers its page; landing on a squad lets you join it.
import { Image } from 'expo-image'
import { useEffect, useRef, useState } from 'react'
import { Animated, StyleSheet, Text, View } from 'react-native'
import { FeedEvent } from '../../lib/mockFeedEvents'
import { SQUADS } from '../../lib/mockHomeData'
import GradientFill, { GradientFallback } from '../GradientFill'
import { homeFonts } from '../../lib/theme'
import { themed } from './useHomeTheme'
import InkButton from './InkButton'
import SectionHeader, { HOME_PAD } from './SectionHeader'
import { openEventPage } from './SpotlightCarousel'

// Same soft blobs as the You tab's bottom bubble.
const GRADIENT = {
  css: [
    'radial-gradient(70% 80% at 90% 0%, #A7BCCB, transparent 70%)',
    'radial-gradient(70% 80% at 0% 60%, #7FA66A, transparent 70%)',
    'radial-gradient(70% 70% at 100% 100%, #8FB07E, transparent 70%)',
    'linear-gradient(180deg, #9DBA8C, #A3BE8E 55%, #B3C8C6)',
  ].join(', '),
  fallback: { colors: ['#9DBA8C', '#A3BE8E', '#B3C8C6'], locations: [0, 0.55, 1] } as GradientFallback,
}

// The same blue-green bubble at night, dimmed so it sits well on the black page.
const DARK_GRADIENT = {
  css: [
    'radial-gradient(70% 80% at 90% 0%, #56697A, transparent 70%)',
    'radial-gradient(70% 80% at 0% 60%, #4A6A3E, transparent 70%)',
    'radial-gradient(70% 70% at 100% 100%, #4F6B47, transparent 70%)',
    'linear-gradient(180deg, #4E6646, #50684A 55%, #546C6E)',
  ].join(', '),
  fallback: { colors: ['#4E6646', '#50684A', '#546C6E'], locations: [0, 0.55, 1] } as GradientFallback,
}

type Props = {
  events: FeedEvent[]
  onToast: (message: string) => void
}

type Option = { kicker: string; title: string; photo?: number; imageUrl?: string; event?: FeedEvent }

export default function WhimRoulette({ events, onToast }: Props) {
  const { styles, dark } = useStyles()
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
      <SectionHeader title="Can’t decide? Spin it." />
      <View style={styles.card}>
        <GradientFill
          css={(dark ? DARK_GRADIENT : GRADIENT).css}
          fallback={(dark ? DARK_GRADIENT : GRADIENT).fallback}
          style={styles.cardShape}
        />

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

const useStyles = themed((c) =>
  StyleSheet.create({
  section: { paddingTop: 28 },
  card: {
    marginHorizontal: HOME_PAD,
    padding: 14,
    shadowColor: c.shadow,
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5,
  },
  cardShape: { borderRadius: 26 },
  slot: {
    minHeight: 72,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: c.dashed,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: c.paper,
    justifyContent: 'center',
  },
  slotHint: { color: c.muted, fontFamily: homeFonts.hand, fontSize: 20, textAlign: 'center' },
  slotRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 48, height: 48, borderRadius: 14, backgroundColor: c.sage },
  slotText: { flex: 1 },
  slotKicker: { color: c.green, fontFamily: homeFonts.label, fontSize: 10, letterSpacing: 1 },
  slotTitle: { color: c.ink, fontFamily: homeFonts.semiBold, fontSize: 16, marginTop: 2 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 14 },
  button: { flex: 1 },
})
)
