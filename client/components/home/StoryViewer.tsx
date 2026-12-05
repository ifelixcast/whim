// Full-screen highlight viewer, like Instagram stories.
// Each photo plays for a few seconds with a progress bar at the top. Tap the right side to skip,
// the left side to go back, and hold anywhere to pause. After a highlight's last photo it moves on
// to the next highlight, and closes after the last one.
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, GestureResponderEvent, Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Highlight } from '../../lib/mockHomeData'
import { homeColors, homeFonts } from '../../lib/theme'
import AvatarStack from './AvatarStack'
import InkButton from './InkButton'

const SLIDE_MS = 5000
const TAP_MS = 220 // shorter than this is a tap; longer is a hold (pause)

type Props = {
  highlights: Highlight[]
  startIndex: number
  onSeen: (id: string) => void
  onClose: () => void
}

export default function StoryViewer({ highlights, startIndex, onSeen, onClose }: Props) {
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const [pos, setPos] = useState({ story: startIndex, slide: 0 })
  const [progress] = useState(() => new Animated.Value(0))
  // Highlights you've tapped "I'm in next time" on.
  const [onList, setOnList] = useState<Set<string>>(new Set())
  const pressedAt = useRef(0)

  const highlight = highlights[pos.story]

  // Next photo, else the next highlight, else close.
  function goNext() {
    if (pos.slide < highlight.slides.length - 1) {
      setPos({ story: pos.story, slide: pos.slide + 1 })
    } else if (pos.story < highlights.length - 1) {
      onSeen(highlights[pos.story + 1].id)
      setPos({ story: pos.story + 1, slide: 0 })
    } else {
      progress.stopAnimation()
      onClose()
    }
  }

  // Previous photo, else the previous highlight's first photo, else restart this one.
  function goPrev() {
    if (pos.slide > 0) setPos({ story: pos.story, slide: pos.slide - 1 })
    else if (pos.story > 0) setPos({ story: pos.story - 1, slide: 0 })
    else {
      setPos({ story: pos.story, slide: 0 })
      startFrom(0)
    }
  }

  // Runs the current photo's progress bar from `from` (0 to 1); moves on when it fills.
  function startFrom(from: number) {
    progress.setValue(from)
    Animated.timing(progress, {
      toValue: 1,
      duration: SLIDE_MS * (1 - from),
      easing: Easing.linear,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) goNext()
    })
  }

  // Start each photo's timer when it appears; stop it when it changes or the viewer closes.
  useEffect(() => {
    startFrom(0)
    return () => progress.stopAnimation()
    // Only restart when the photo changes, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos.story, pos.slide])

  // Hold to pause.
  function onPressIn() {
    pressedAt.current = Date.now()
    progress.stopAnimation()
  }

  // A quick tap moves left or right; letting go after a hold resumes.
  function onPressOut(event: GestureResponderEvent) {
    if (Date.now() - pressedAt.current < TAP_MS) {
      if (event.nativeEvent.pageX < width / 3) goPrev()
      else goNext()
    } else {
      progress.stopAnimation((value) => startFrom(value))
    }
  }

  function close() {
    progress.stopAnimation()
    onClose()
  }

  function toggleList() {
    setOnList((prev) => {
      const next = new Set(prev)
      if (next.has(highlight.id)) next.delete(highlight.id)
      else next.add(highlight.id)
      return next
    })
  }

  const joined = onList.has(highlight.id)

  return (
    <Modal visible animationType="fade" onRequestClose={close} statusBarTranslucent>
      <View style={styles.screen}>
        <Image
          source={highlight.slides[pos.slide]}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={180}
        />
        <LinearGradient
          colors={['rgba(0,0,0,0.6)', 'rgba(0,0,0,0)']}
          style={[styles.topShade, { height: insets.top + 150 }]}
          pointerEvents="none"
        />
        <LinearGradient
          colors={['rgba(4,30,28,0)', 'rgba(4,30,28,0.75)', 'rgba(4,30,28,0.95)']}
          locations={[0, 0.45, 1]}
          style={styles.bottomShade}
          pointerEvents="none"
        />

        {/* Tap / hold anywhere that isn't a button. */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          accessibilityLabel="Tap right for next, left for previous, hold to pause"
        />

        {/* Progress bars and header. */}
        <View style={[styles.top, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
          <View style={styles.bars} pointerEvents="none">
            {highlight.slides.map((_, i) => (
              <View key={i} style={styles.barTrack}>
                {i < pos.slide ? (
                  <View style={[styles.barFill, { transform: [{ scaleX: 1 }] }]} />
                ) : i === pos.slide ? (
                  <Animated.View style={[styles.barFill, { transform: [{ scaleX: progress }] }]} />
                ) : null}
              </View>
            ))}
          </View>

          <View style={styles.header} pointerEvents="box-none">
            <AvatarStack people={highlight.crew} size={32} max={3} ring="rgba(255,255,255,0.9)" />
            <View style={styles.headerText} pointerEvents="none">
              <Text style={styles.headerTitle}>{highlight.title}</Text>
              <Text style={styles.headerMeta}>
                {highlight.when} · {highlight.crew.length} went
              </Text>
            </View>
            <Pressable
              onPress={close}
              hitSlop={12}
              style={styles.close}
              accessibilityRole="button"
              accessibilityLabel="Close highlights"
            >
              <Image
                source={require('../../assets/images/icons/close.svg')}
                tintColor="#FFFFFF"
                style={styles.closeIcon}
              />
            </Pressable>
          </View>
        </View>

        {/* The story itself. */}
        <View style={[styles.bottom, { paddingBottom: insets.bottom + 20 }]} pointerEvents="box-none">
          <View style={styles.stamp} pointerEvents="none">
            <Text style={styles.stampText}>MET ON WHIM</Text>
          </View>
          <Text style={styles.headline}>{highlight.headline}</Text>
          <View style={styles.eventRow} pointerEvents="none">
            <Image
              source={require('../../assets/images/icons/pin.svg')}
              tintColor={homeColors.butter}
              style={styles.pin}
            />
            <Text style={styles.event}>{highlight.event}</Text>
          </View>

          {/* The quote, on a scrap of paper taped to the photo. */}
          <View style={styles.note} pointerEvents="none">
            <Image
              source={require('../../assets/images/scrapbook/scrap-tape-kraft.svg')}
              style={styles.tape}
              contentFit="fill"
            />
            <Text style={styles.quote}>“{highlight.quote}”</Text>
            <View style={styles.quoteByRow}>
              <Image source={highlight.quoteBy.photo} style={styles.quoteAvatar} contentFit="cover" />
              <Text style={styles.quoteBy}>{highlight.quoteBy.name}</Text>
            </View>
          </View>

          <InkButton
            label={joined ? 'You’re on the list for the next one' : 'I’m in for the next one'}
            variant={joined ? 'done' : 'secondary'}
            onPress={toggleList}
            block
            style={styles.cta}
          />
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  topShade: { position: 'absolute', top: 0, left: 0, right: 0 },
  bottomShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '62%' },
  top: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 12 },
  bars: { flexDirection: 'row', gap: 4 },
  barTrack: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.35)',
    overflow: 'hidden',
  },
  barFill: { flex: 1, backgroundColor: '#FFFFFF', transformOrigin: 'left' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  headerText: { flex: 1 },
  headerTitle: { color: '#FFFFFF', fontFamily: homeFonts.bold, fontSize: 16 },
  headerMeta: { color: 'rgba(255,255,255,0.8)', fontFamily: homeFonts.medium, fontSize: 12.5 },
  close: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  closeIcon: { width: 16, height: 16 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20 },
  stamp: {
    alignSelf: 'flex-start',
    backgroundColor: homeColors.butter,
    borderWidth: 1.5,
    borderColor: homeColors.ink,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    transform: [{ rotate: '-3deg' }],
  },
  stampText: { color: homeColors.ink, fontFamily: homeFonts.label, fontSize: 11, letterSpacing: 1 },
  headline: {
    color: '#FFFFFF',
    fontFamily: homeFonts.display,
    fontSize: 36,
    lineHeight: 42,
    marginTop: 12,
  },
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  pin: { width: 14, height: 14 },
  event: { color: 'rgba(255,255,255,0.88)', fontFamily: homeFonts.medium, fontSize: 14 },
  note: {
    marginTop: 22,
    marginHorizontal: 6,
    paddingTop: 18,
    paddingBottom: 14,
    paddingHorizontal: 16,
    backgroundColor: homeColors.paper,
    borderRadius: 2,
    transform: [{ rotate: '-1.5deg' }],
  },
  tape: {
    position: 'absolute',
    top: -12,
    alignSelf: 'center',
    width: 92,
    height: 22,
    transform: [{ rotate: '3deg' }],
  },
  quote: { color: homeColors.ink, fontFamily: homeFonts.hand, fontSize: 21, lineHeight: 24 },
  quoteByRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  quoteAvatar: { width: 24, height: 24, borderRadius: 12 },
  quoteBy: { color: homeColors.muted, fontFamily: homeFonts.semiBold, fontSize: 13 },
  cta: { marginTop: 18 },
})
