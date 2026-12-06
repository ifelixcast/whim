// Everything the scrapbook needs that isn't a screen: the built-in papers, scraps,
// fonts and ink colors, plus helpers for photo access and uploads.
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Alert, Linking } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { supabase } from './supabase'
import { fonts } from './theme'
import { ScrapbookFont, ScrapbookItem, ScrapbookTextItem } from '../../shared/types'

// Every page is 300 x 400 "page units"; the app scales this to fit the screen.
export const PAGE = { width: 300, height: 400 }

// The private Supabase Storage bucket photos go in (created by server/supabase/scrapbook.sql).
export const PHOTO_BUCKET = 'scrapbook'

// ---- Papers (page backgrounds) ----
// `ink` is the color used for the page's header line, so it stays readable on dark papers.
export const PAPERS: Record<string, { label: string; source: number; ink: string }> = {
  grid: { label: 'Grid', source: require('../assets/images/scrapbook/paper-grid.svg'), ink: '#16262E' },
  lined: { label: 'Lined', source: require('../assets/images/scrapbook/paper-lined.svg'), ink: '#16262E' },
  dots: { label: 'Dots', source: require('../assets/images/scrapbook/paper-dots.svg'), ink: '#16262E' },
  cream: { label: 'Cream', source: require('../assets/images/scrapbook/paper-cream.svg'), ink: '#16262E' },
  kraft: { label: 'Kraft', source: require('../assets/images/scrapbook/paper-kraft.svg'), ink: '#2B1D00' },
  green: { label: 'Whim green', source: require('../assets/images/scrapbook/paper-green.svg'), ink: '#F7F0E6' },
}
export const DEFAULT_PAPER = 'grid'
// Saved as a page's paper when you delete it, so its activity stops showing in your scrapbook.
// (Deleting the row instead would just bring the activity back as a blank page.)
export const DELETED_PAPER = 'deleted'

// ---- Scraps (built-in stickers) ----
// `aspect` is height / width of the artwork; `width` is its starting size in page units;
// `group` is the heading it's listed under in the Scraps picker.
export const SCRAP_GROUPS = ['Tape', 'Paper bits', 'Doodles', 'Stickers'] as const
type ScrapGroup = (typeof SCRAP_GROUPS)[number]

const scrap = (label: string, group: ScrapGroup, source: number, aspect: number, width: number) => ({
  label,
  group,
  source,
  aspect,
  width,
})

export const SCRAPS: Record<string, ReturnType<typeof scrap>> = {
  // Tape
  'tape-white': scrap('Clear', 'Tape', require('../assets/images/scrapbook/scrap-tape-white.svg'), 36 / 160, 110),
  'tape-stripe': scrap('Striped', 'Tape', require('../assets/images/scrapbook/scrap-tape-stripe.svg'), 36 / 160, 110),
  'tape-green': scrap('Green', 'Tape', require('../assets/images/scrapbook/scrap-tape-green.svg'), 36 / 160, 110),
  'tape-kraft': scrap('Masking', 'Tape', require('../assets/images/scrapbook/scrap-tape-kraft.svg'), 36 / 160, 110),
  'tape-dots': scrap('Dotted', 'Tape', require('../assets/images/scrapbook/scrap-tape-dots.svg'), 36 / 160, 110),
  // Paper bits
  'torn-grid': scrap('Torn paper', 'Paper bits', require('../assets/images/scrapbook/scrap-torn-grid.svg'), 110 / 140, 130),
  sticky: scrap('Sticky note', 'Paper bits', require('../assets/images/scrapbook/scrap-sticky.svg'), 1, 100),
  ticket: scrap('Ticket', 'Paper bits', require('../assets/images/scrapbook/scrap-ticket.svg'), 80 / 160, 110),
  tag: scrap('Tag', 'Paper bits', require('../assets/images/scrapbook/scrap-tag.svg'), 80 / 150, 110),
  postage: scrap('Postage stamp', 'Paper bits', require('../assets/images/scrapbook/scrap-postage.svg'), 120 / 100, 64),
  film: scrap('Film strip', 'Paper bits', require('../assets/images/scrapbook/scrap-film.svg'), 80 / 192, 150),
  clip: scrap('Paperclip', 'Paper bits', require('../assets/images/scrapbook/scrap-clip.svg'), 110 / 40, 22),
  // Doodles
  arrow: scrap('Arrow', 'Doodles', require('../assets/images/scrapbook/scrap-arrow.svg'), 140 / 80, 34),
  circle: scrap('Circle', 'Doodles', require('../assets/images/scrapbook/scrap-circle.svg'), 80 / 200, 140),
  squiggle: scrap('Squiggle', 'Doodles', require('../assets/images/scrapbook/scrap-squiggle.svg'), 40 / 200, 140),
  star: scrap('Star', 'Doodles', require('../assets/images/scrapbook/scrap-star.svg'), 1, 70),
  sparkle: scrap('Sparkles', 'Doodles', require('../assets/images/scrapbook/scrap-sparkle.svg'), 1, 64),
  speech: scrap('Speech bubble', 'Doodles', require('../assets/images/scrapbook/scrap-speech.svg'), 110 / 140, 120),
  music: scrap('Music', 'Doodles', require('../assets/images/scrapbook/scrap-music.svg'), 1, 54),
  // Stickers
  stamp: scrap('Stamp', 'Stickers', require('../assets/images/scrapbook/scrap-stamp.svg'), 1, 80),
  burst: scrap('Burst', 'Stickers', require('../assets/images/scrapbook/scrap-burst.svg'), 1, 70),
  heart: scrap('Heart', 'Stickers', require('../assets/images/scrapbook/scrap-heart.svg'), 110 / 120, 60),
  smiley: scrap('Smiley', 'Stickers', require('../assets/images/scrapbook/scrap-smiley.svg'), 1, 56),
  flower: scrap('Daisy', 'Stickers', require('../assets/images/scrapbook/scrap-flower.svg'), 1, 64),
  sun: scrap('Sun', 'Stickers', require('../assets/images/scrapbook/scrap-sun.svg'), 1, 64),
  pin: scrap('Map pin', 'Stickers', require('../assets/images/scrapbook/scrap-pin.svg'), 110 / 80, 40),
  pizza: scrap('Pizza', 'Stickers', require('../assets/images/scrapbook/scrap-pizza.svg'), 140 / 120, 56),
  cassette: scrap('Cassette', 'Stickers', require('../assets/images/scrapbook/scrap-cassette.svg'), 100 / 160, 110),
}

// ---- Text styles ----
// Fonts are loaded in client/app/_layout.tsx. `lineHeight` is a multiple of the font size.
export const TEXT_FONTS: Record<ScrapbookFont, { label: string; family: string; lineHeight: number }> = {
  hand: { label: 'Handwritten', family: fonts.hand, lineHeight: 1.1 },
  mono: { label: 'Typewriter', family: fonts.mono, lineHeight: 1.3 },
  headline: { label: 'Bold', family: fonts.bold, lineHeight: 1.15 },
  serif: { label: 'Serif', family: fonts.serif, lineHeight: 1.15 },
}

// Pen colors for text.
export const INKS = ['#16262E', '#0B5F5C', '#F04400', '#2E5AAC', '#F7F0E6']

// A short random id for a new item on a page.
export function newItemId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
}

// A small random tilt, so things look stuck on by hand.
export function randomTilt(maxDegrees = 6) {
  return Math.round((Math.random() * 2 - 1) * maxDegrees)
}

// What a page looks like before anyone has edited it: grid paper with the event title.
export function defaultItems(title: string): ScrapbookItem[] {
  const titleItem: ScrapbookTextItem = {
    id: 'title',
    kind: 'text',
    text: title,
    font: 'hand',
    color: '#16262E',
    size: 24,
    label: false,
    x: 22,
    y: 38,
    w: 250,
    rotation: -2,
  }
  return [titleItem]
}

// "NOV '26" for the page's header line.
export function pageDateLabel(iso: string) {
  const date = new Date(iso)
  const month = date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()
  return `${month} '${String(date.getFullYear()).slice(2)}`
}

// ---- Photo library access ----
// Asks for photo access the first time. Returns 'all', 'limited' (iOS/Android 14+ when the
// person picks "Limit Access"), or 'none'. If they said no before, offers a link to Settings,
// because the phone won't show the system prompt a second time.
export async function ensurePhotoAccess(): Promise<'all' | 'limited' | 'none'> {
  let permission = await ImagePicker.getMediaLibraryPermissionsAsync()
  if (!permission.granted && permission.canAskAgain) {
    permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
  }

  if (permission.granted) {
    return permission.accessPrivileges === 'limited' ? 'limited' : 'all'
  }

  Alert.alert('Allow photo access', 'To add photos to your scrapbook, let Whim! use your photos in Settings.', [
    { text: 'Not now', style: 'cancel' },
    { text: 'Open Settings', onPress: () => Linking.openSettings() },
  ])
  return 'none'
}

// Uploads one picked photo to the user's folder in the scrapbook bucket.
// Returns its storage path, which is what gets saved on the page.
export async function uploadScrapbookPhoto(userId: string, asset: ImagePicker.ImagePickerAsset) {
  const contentType = asset.mimeType ?? 'image/jpeg'
  const extension = contentType === 'image/png' ? 'png' : 'jpg'
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`

  // Read the file from the phone as raw bytes, which is what Supabase Storage expects.
  const body = await (await fetch(asset.uri)).arrayBuffer()
  const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, body, { contentType })
  if (error) throw error
  return path
}

// Turns storage paths into temporary links the app can show (valid for an hour,
// since the bucket is private). Returns { path: url }.
export async function signedPhotoUrls(paths: string[]) {
  const urls: Record<string, string> = {}
  if (paths.length === 0) return urls
  const { data } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(paths, 60 * 60)
  for (const row of data ?? []) {
    if (row.path && row.signedUrl) urls[row.path] = row.signedUrl
  }
  return urls
}

// Every photo path on a list of pages, for signedPhotoUrls().
export function photoPaths(items: ScrapbookItem[]) {
  return items.flatMap((item) => (item.kind === 'photo' ? [item.path] : []))
}

// ---- Loading your pages ----
// One entry per activity you joined or hosted (newest first), with your saved page for it.
// `started` is false when you haven't made a page for it yet (it shows as a blank page, and is
// offered in the "New scrapbook" picker). `deleted` ones are hidden, and only offered in the picker.
// Cancelled activities are left out.
export type ScrapbookEntry = {
  eventId: number
  title: string
  startsAt: string
  hosted: boolean
  paper: string
  items: ScrapbookItem[]
  started: boolean
  deleted: boolean
}

// Deleted pages are also remembered on the phone (per user), so a delete always sticks here
// even if saving the "deleted" marker to the database didn't go through.
const hiddenKey = (userId: string) => `whim.scrapbook.hidden.${userId}`
async function readHidden(userId: string) {
  const saved = await AsyncStorage.getItem(hiddenKey(userId)).catch(() => null)
  return new Set<number>(saved ? (JSON.parse(saved) as number[]) : [])
}
async function setHidden(userId: string, eventId: number, hidden: boolean) {
  const ids = await readHidden(userId)
  if (hidden) ids.add(eventId)
  else ids.delete(eventId)
  await AsyncStorage.setItem(hiddenKey(userId), JSON.stringify([...ids])).catch(() => {})
}

export async function loadScrapbookEntries(userId: string): Promise<ScrapbookEntry[]> {
  // Events you joined...
  const { data: joinedRows } = await supabase.from('event_buddies').select('event_id').eq('profile_id', userId)
  const joinedIds: number[] = (joinedRows ?? []).map((row) => row.event_id)
  // ...plus events you hosted.
  const filter = joinedIds.length > 0 ? `profile_id.eq.${userId},id.in.(${joinedIds.join(',')})` : `profile_id.eq.${userId}`
  const { data: events } = await supabase
    .from('events')
    .select('id, title, starts_at, profile_id, status')
    .or(filter)
    .neq('status', 'cancelled')
    .order('starts_at', { ascending: false })

  const { data: pages } = await supabase.from('scrapbook_pages').select('event_id, paper, items').eq('profile_id', userId)
  const pageByEvent = new Map<number, { paper: string; items: ScrapbookItem[] }>((pages ?? []).map((page) => [page.event_id, page]))

  const hidden = await readHidden(userId)
  return (events ?? []).map((event) => {
    const page = pageByEvent.get(event.id)
    const deleted = page?.paper === DELETED_PAPER || hidden.has(event.id)
    return {
      eventId: event.id,
      title: event.title,
      startsAt: event.starts_at,
      hosted: event.profile_id === userId,
      paper: page && !deleted ? page.paper : DEFAULT_PAPER,
      items: page && !deleted ? page.items : defaultItems(event.title),
      started: !!page && !deleted,
      deleted,
    }
  })
}

// Makes a new page for an activity (grid paper with its title), when you ask for one.
export async function createScrapbookPage(userId: string, eventId: number, title: string) {
  await setHidden(userId, eventId, false)
  // Upsert, so it also works for an activity whose page you deleted before.
  return supabase.from('scrapbook_pages').upsert(
    {
      profile_id: userId,
      event_id: eventId,
      paper: DEFAULT_PAPER,
      items: defaultItems(title),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'profile_id,event_id' }
  )
}

// Deletes your page for an activity (and the photos on it) and hides the activity from your
// scrapbook. You can make it again from "New scrapbook".
export async function deleteScrapbookPage(userId: string, eventId: number, items: ScrapbookItem[]) {
  // Hidden on this phone right away, whatever the database says.
  await setHidden(userId, eventId, true)
  const marker = { paper: DELETED_PAPER, items: [], updated_at: new Date().toISOString() }
  // Mark your existing page as deleted...
  const updated = await supabase
    .from('scrapbook_pages')
    .update(marker)
    .eq('profile_id', userId)
    .eq('event_id', eventId)
    .select('id')
  if (updated.error) return { error: updated.error }
  // ...or, if you never started one, save a deleted marker so the activity stays out on other phones too.
  if (!updated.data || updated.data.length === 0) {
    const inserted = await supabase
      .from('scrapbook_pages')
      .insert({ ...marker, profile_id: userId, event_id: eventId })
      .select('id')
    if (inserted.error) return { error: inserted.error }
  }
  const paths = photoPaths(items)
  // A leftover photo only wastes storage, so a failure here isn't shown.
  if (paths.length > 0) await supabase.storage.from(PHOTO_BUCKET).remove(paths)
  return { error: null }
}
