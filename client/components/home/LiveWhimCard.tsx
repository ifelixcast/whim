// One live whim: an activity someone posted in the app (from Supabase) that hasn't expired yet.
// A square card: a LIVE countdown, the host, the spots left, and a Join ("I'm down") button.
// Your own whim opens the create screen in edit mode when you tap it.
// A whim with a cover photo (or a photo backdrop) shows it behind the card, like the squad cards.
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { BuddyStatus, Event } from '../../../shared/types'
import { avatarColors, homeFonts } from '../../lib/theme'
import { themed } from './useHomeTheme'
import InkButton from './InkButton'
import LiveDot from './LiveDot'

// An event as the feed loads it: with the host's name and everyone's join status attached.
export type LiveWhim = Event & {
  profiles: { name: string | null; username: string | null; avatar_url: string | null } | null
  event_buddies: { status: BuddyStatus }[]
}

type Props = {
  size: number // width and height of the square
  whim: LiveWhim
  status: BuddyStatus | undefined // yours, if you've joined
  userId: string | undefined
  now: number // so countdowns update without reading the clock during render
  onJoin: (eventId: number) => void
}

// How many people are in, and how many spots are left (null when there's no limit).
function spots(whim: LiveWhim) {
  const going = whim.event_buddies.filter((b) => b.status === 'accepted').length
  const left = whim.max_participants == null ? null : Math.max(0, whim.max_participants - going)
  return { going, left }
}

// "12 min left", "1 hr 5 min left".
function timeLeft(expiresAt: string, now: number) {
  const minutes = Math.max(0, Math.round((new Date(expiresAt).getTime() - now) / 60000))
  if (minutes < 60) return `${minutes} min left`
  return `${Math.floor(minutes / 60)} hr ${minutes % 60} min left`
}

// Same color for the same person every time.
function colorFor(id: string) {
  let sum = 0
  for (const ch of id) sum += ch.charCodeAt(0)
  return avatarColors[sum % avatarColors.length]
}

export default function LiveWhimCard({ size, whim, status, userId, now, onJoin }: Props) {
  const { styles } = useStyles()
  const isHost = whim.profile_id === userId
  const joined = status === 'accepted'
  const hostName = isHost ? 'You' : whim.profiles?.name || whim.profiles?.username || 'Someone'
  const { going, left } = spots(whim)
  const total = whim.max_participants
  const urgent = (new Date(whim.expires_at).getTime() - now) / 60000 <= 15
  const photo = whim.cover_url ?? (whim.backdrop === 'photo' ? whim.backdrop_url : null)

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/create', params: { eventId: String(whim.id) } })}
      disabled={!isHost}
      style={({ pressed }) => [styles.card, photo && styles.photoCard, { width: size, height: size }, pressed && styles.pressed]}
      accessibilityRole={isHost ? 'button' : undefined}
      accessibilityLabel={isHost ? `Edit your whim, ${whim.title}` : undefined}
    >
      {photo ? (
        <>
          <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
          {/* Darkens the photo so the text stays readable. */}
          <LinearGradient
            colors={['rgba(28,36,32,0.25)', 'rgba(28,36,32,0.6)', 'rgba(28,36,32,0.94)']}
            locations={[0, 0.45, 1]}
            style={StyleSheet.absoluteFill}
          />
        </>
      ) : null}

      <View style={[styles.liveRow, photo && styles.livePill]}>
        <LiveDot size={6} />
        <Text style={[styles.live, urgent && styles.liveUrgent]}>LIVE · {timeLeft(whim.expires_at, now).toUpperCase()}</Text>
      </View>

      <Text style={[styles.title, photo && styles.onPhoto]} numberOfLines={2}>
        {whim.title}
      </Text>
      {whim.description ? (
        <Text style={[styles.body, photo && styles.onPhotoSoft]} numberOfLines={1}>
          {whim.description}
        </Text>
      ) : null}

      <View style={styles.hostRow}>
        {/* The host's profile photo; their first initial on a color until they've added one. */}
        <View style={[styles.hostAvatar, { backgroundColor: colorFor(whim.profile_id) }]}>
          {whim.profiles?.avatar_url ? (
            <Image source={{ uri: whim.profiles.avatar_url }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <Text style={styles.hostInitial}>{hostName[0]?.toUpperCase()}</Text>
          )}
        </View>
        <Text style={[styles.host, photo && styles.onPhotoSoft]} numberOfLines={1}>
          <Text style={[styles.hostName, photo && styles.onPhoto]}>{hostName}</Text>
          {isHost ? ' are hosting' : ' is hosting'}
          {whim.location_name ? ` · ${whim.location_name}` : ''}
        </Text>
      </View>

      {/* Pushes the spots and button to the bottom of the square. */}
      <View style={styles.spacer} />

      {total ? (
        <View style={[styles.bar, photo && styles.barOnPhoto]}>
          <View style={[styles.barFill, { flex: Math.min(going, total) }]} />
          <View style={{ flex: Math.max(0, total - going) }} />
        </View>
      ) : null}

      <View style={styles.bottomRow}>
        <Text style={[styles.spotsText, photo && styles.onPhoto]}>
          {left === null
            ? `${going} going`
            : left === 0
              ? 'Full'
              : `${going} going · ${left === 1 ? '1 spot left' : `${left} spots left`}`}
        </Text>
        {isHost ? (
          <Text style={styles.tag}>EDIT ✎</Text>
        ) : joined ? (
          <Text style={[styles.tag, styles.tagIn]}>YOU’RE IN</Text>
        ) : whim.status === 'full' || left === 0 ? null : (
          <InkButton label="I’m down" size="sm" onPress={() => onJoin(whim.id)} accessibilityLabel={`Join ${whim.title}`} />
        )}
      </View>
    </Pressable>
  )
}

const useStyles = themed((c) =>
  StyleSheet.create({
  // A green edge on the left marks these as real, happening now (squad cards don't have it).
  card: {
    backgroundColor: c.paper,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: c.frostedBorder,
    shadowColor: c.shadow,
    shadowOpacity: 0.1,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: c.green,
  },
  pressed: { opacity: 0.85 },
  // With a photo: clipped to the corners, white text, and the LIVE line on a frosted pill.
  // No borders (the green edge or the outline), so the photo reaches every edge of the card.
  photoCard: { overflow: 'hidden', backgroundColor: c.ink, borderWidth: 0, borderLeftWidth: 0 },
  onPhoto: { color: '#FFFFFF' },
  onPhotoSoft: { color: 'rgba(255,255,255,0.85)' },
  livePill: {
    alignSelf: 'flex-start',
    marginLeft: 0,
    paddingLeft: 4,
    paddingRight: 10,
    paddingVertical: 3,
    borderRadius: 14,
    backgroundColor: c.frosted,
    borderWidth: 1,
    borderColor: c.frostedBorder,
  },
  barOnPhoto: { backgroundColor: 'rgba(255,255,255,0.25)' },
  liveRow: { flexDirection: 'row', alignItems: 'center', marginLeft: -4 },
  live: { color: c.green, fontFamily: homeFonts.label, fontSize: 11, letterSpacing: 1 },
  liveUrgent: { color: c.coral },
  title: { color: c.ink, fontFamily: homeFonts.display, fontSize: 18, lineHeight: 24, marginTop: 6 },
  body: { color: c.muted, fontFamily: homeFonts.regular, fontSize: 14, lineHeight: 20, marginTop: 4 },
  hostRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  spacer: { flex: 1 },
  hostAvatar: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  hostInitial: { color: c.ink, fontFamily: homeFonts.bold, fontSize: 11 },
  host: { flex: 1, color: c.muted, fontFamily: homeFonts.regular, fontSize: 13 },
  hostName: { color: c.ink, fontFamily: homeFonts.semiBold },
  bar: {
    flexDirection: 'row',
    height: 6,
    borderRadius: 3,
    backgroundColor: c.line,
    overflow: 'hidden',
    marginTop: 8,
  },
  barFill: { backgroundColor: c.green },
  bottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, gap: 10 },
  spotsText: { flex: 1, color: c.ink, fontFamily: homeFonts.semiBold, fontSize: 13 },
  // Small pills, like the You tab's interest chips.
  tag: {
    color: c.brownText,
    fontFamily: homeFonts.label,
    fontSize: 10.5,
    letterSpacing: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    overflow: 'hidden',
    backgroundColor: c.brown,
  },
  tagIn: { backgroundColor: c.green },
})
)
