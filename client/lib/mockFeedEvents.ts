// FAKE events for building the homepage carousel before real data exists.
// Delete this file once the feed loads events from Supabase.

export type FeedEvent = {
   latitude?: number
  longitude?: number
  id: string
  title: string
  when: string
  where: string
  going?: number
  imageUrl?: string
  url?: string // link to the full event page
  color: string // card background when there's no image
}

export const MOCK_FEED_EVENTS: FeedEvent[] = [
  { id: '1', title: 'Pickup basketball', when: 'Today, 6:00 PM', where: 'Carter Playground', going: 8, color: '#0F7C7A' },
  { id: '2', title: 'Study session', when: 'Today, 7:30 PM', where: 'Snell Library', going: 5, color: '#14303A' },
  { id: '3', title: 'Thrift swap', when: 'Sat, 1:00 PM', where: 'Boston Common', going: 22, color: '#B5522B' },
  { id: '4', title: 'Sunset picnic', when: 'Sun, 5:30 PM', where: 'The Esplanade', going: 14, color: '#5B7F3A' },
  { id: '5', title: 'Open mic night', when: 'Fri, 9:00 PM', where: 'Cafe on Huntington', going: 31, color: '#6B4E8C' },
]