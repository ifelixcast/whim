// Fetches specific Eventbrite events by ID (Eventbrite no longer allows location search).
// QUICK TEST ONLY: the token is bundled into the app. Move this to a server before merging.
import { FeedEvent } from './mockFeedEvents'

const TOKEN = process.env.EXPO_PUBLIC_EVENTBRITE_TOKEN


const FALLBACK_COLORS = ['#0F7C7A', '#14303A', '#2F6F8F', '#5B7F3A', '#6B4E8C']

function formatWhen(isoLocal: string) {
  const date = new Date(isoLocal)
  const day = date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
  const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  return `${day}, ${time}`
}

async function fetchOne(id: string, index: number): Promise<FeedEvent | null> {
  const response = await fetch(`https://www.eventbriteapi.com/v3/events/${id}/?expand=venue`, {
    headers: { Authorization: `Bearer ${TOKEN}` },
  })
  if (!response.ok) {
    console.warn(`Eventbrite event ${id} failed: ${response.status}`)
    return null
  }
  const event = await response.json()
  return {
    id,
    title: event.name?.text ?? 'Untitled event',
    when: event.start?.local ? formatWhen(event.start.local) : '',
    where: event.venue?.name ?? 'Online',
    imageUrl: event.logo?.original?.url ?? event.logo?.url ?? undefined,
    url: event.url,
    latitude: event.venue?.latitude ? Number(event.venue.latitude) : undefined,
    longitude: event.venue?.longitude ? Number(event.venue.longitude) : undefined,
    color: FALLBACK_COLORS[index % FALLBACK_COLORS.length],
  }
}

export async function fetchFeaturedEvents(): Promise<FeedEvent[]> {
  if (!TOKEN || FEATURED_EVENT_IDS.length === 0) return []
  const results = await Promise.all(FEATURED_EVENT_IDS.map(fetchOne))
  return results.filter((event): event is FeedEvent => event !== null)
}

export const FEATURED_EVENT_IDS: string[] = [
  '2000162687441',
  '2003634851778',
  '2004393984364',
  '2002654955883', 
  '1859893785379',
  '1989835011083'
]