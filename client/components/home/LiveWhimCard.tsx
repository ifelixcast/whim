// One live whim: an activity someone posted in the app (from Supabase) that hasn't expired yet.
// Shows a LIVE countdown, the host, the spots left, and a Join ("I'm down") button.
import { StyleSheet, Text, View } from 'react-native'
import { BuddyStatus, Event } from '../../../shared/types'
import { avatarColors, homeColors, homeFonts } from '../../lib/theme'
import InkButton from './InkButton'
import LiveDot from './LiveDot'

// An event as the feed loads it: with the host's name and everyone's join status attached.
export type LiveWhim = Event & {
  profiles: { name: string | null; username: string | null } | null
  event_buddies: { status: BuddyStatus }[]
}

type Props = {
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

export default function LiveWhimCard({ whim, status, userId, now, onJoin }: Props) {
  const isHost = whim.profile_id === userId
  const joined = status === 'accepted'
  const hostName = isHost ? 'You' : whim.profiles?.name || whim.profiles?.username || 'Someone'
  const { going, left } = spots(whim)
  const total = whim.max_participants
  const urgent = (new Date(whim.expires_at).getTime() - now) / 60000 <= 15

  return (
    <View style={styles.card}>
      <View style={styles.liveRow}>
        <LiveDot size={6} />
        <Text style={[styles.live, urgent && styles.liveUrgent]}>LIVE · {timeLeft(whim.expires_at, now).toUpperCase()}</Text>
      </View>

      <Text style={styles.title}>{whim.title}</Text>
      {whim.description ? (
        <Text style={styles.body} numberOfLines={2}>
          {whim.description}
        </Text>
      ) : null}

      <View style={styles.hostRow}>
        <View style={[styles.hostAvatar, { backgroundColor: colorFor(whim.profile_id) }]}>
          <Text style={styles.hostInitial}>{hostName[0]?.toUpperCase()}</Text>
        </View>
        <Text style={styles.host} numberOfLines={1}>
          <Text style={styles.hostName}>{hostName}</Text>
          {isHost ? ' are hosting' : ' is hosting'}
          {whim.location_name ? ` · ${whim.location_name}` : ''}
        </Text>
      </View>

      {total ? (
        <View style={styles.bar}>
          <View style={[styles.barFill, { flex: Math.min(going, total) }]} />
          <View style={{ flex: Math.max(0, total - going) }} />
        </View>
      ) : null}

      <View style={styles.bottomRow}>
        <Text style={styles.spotsText}>
          {left === null
            ? `${going} going`
            : left === 0
              ? 'Full'
              : `${going} going · ${left === 1 ? '1 spot left' : `${left} spots left`}`}
        </Text>
        {isHost ? (
          <Text style={styles.tag}>YOUR WHIM</Text>
        ) : joined ? (
          <Text style={[styles.tag, styles.tagIn]}>YOU’RE IN</Text>
        ) : whim.status === 'full' || left === 0 ? null : (
          <InkButton label="I’m down" size="sm" onPress={() => onJoin(whim.id)} accessibilityLabel={`Join ${whim.title}`} />
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  // A stronger outline than squad cards: these are real, happening now.
  card: {
    backgroundColor: homeColors.paper,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1.5,
    borderColor: homeColors.ink,
  },
  liveRow: { flexDirection: 'row', alignItems: 'center', marginLeft: -4 },
  live: { color: homeColors.teal, fontFamily: homeFonts.label, fontSize: 11, letterSpacing: 0.6, fontVariant: ['tabular-nums'] },
  liveUrgent: { color: homeColors.coral },
  title: { color: homeColors.ink, fontFamily: homeFonts.display, fontSize: 21, lineHeight: 26, marginTop: 4 },
  body: { color: homeColors.muted, fontFamily: homeFonts.regular, fontSize: 14, lineHeight: 20, marginTop: 4 },
  hostRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  hostAvatar: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  hostInitial: { color: homeColors.ink, fontFamily: homeFonts.bold, fontSize: 11 },
  host: { flex: 1, color: homeColors.muted, fontFamily: homeFonts.regular, fontSize: 13 },
  hostName: { color: homeColors.ink, fontFamily: homeFonts.semiBold },
  bar: {
    flexDirection: 'row',
    height: 5,
    borderRadius: 1,
    backgroundColor: homeColors.line,
    overflow: 'hidden',
    marginTop: 12,
  },
  barFill: { backgroundColor: homeColors.teal },
  bottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, gap: 10 },
  spotsText: { flex: 1, color: homeColors.ink, fontFamily: homeFonts.semiBold, fontSize: 13 },
  tag: {
    color: homeColors.ink,
    fontFamily: homeFonts.label,
    fontSize: 10.5,
    letterSpacing: 0.6,
    borderWidth: 1.5,
    borderColor: homeColors.ink,
    borderRadius: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    overflow: 'hidden',
    backgroundColor: homeColors.butter,
  },
  tagIn: { backgroundColor: homeColors.mint },
})
