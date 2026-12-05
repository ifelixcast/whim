// FAKE social data for the Home tab demo: highlight stories, people, squads and the live ticker.
// Photos are bundled in client/assets/images/home (Unsplash photos and randomuser.me portraits),
// so the demo works without loading them over the network.
// Replace with real data once squads and highlights are stored in Supabase.

export type Person = { name: string; photo: number }

const p = {
  mei: { name: 'Mei', photo: require('../assets/images/home/people/women-44.jpg') },
  sofia: { name: 'Sofia', photo: require('../assets/images/home/people/women-26.jpg') },
  hannah: { name: 'Hannah', photo: require('../assets/images/home/people/women-68.jpg') },
  yuna: { name: 'Yuna', photo: require('../assets/images/home/people/women-90.jpg') },
  lena: { name: 'Lena', photo: require('../assets/images/home/people/women-12.jpg') },
  chloe: { name: 'Chloe', photo: require('../assets/images/home/people/women-57.jpg') },
  jordan: { name: 'Jordan', photo: require('../assets/images/home/people/men-32.jpg') },
  sam: { name: 'Sam', photo: require('../assets/images/home/people/men-75.jpg') },
  leo: { name: 'Leo', photo: require('../assets/images/home/people/men-46.jpg') },
  omar: { name: 'Omar', photo: require('../assets/images/home/people/men-11.jpg') },
  ethan: { name: 'Ethan', photo: require('../assets/images/home/people/men-52.jpg') },
  arjun: { name: 'Arjun', photo: require('../assets/images/home/people/men-86.jpg') },
} satisfies Record<string, Person>

export const PEOPLE: Person[] = Object.values(p)

// Picks `count` people starting at `offset`, wrapping around, so each card gets a different crew.
export function crewFor(offset: number, count: number): Person[] {
  return Array.from({ length: count }, (_, i) => PEOPLE[(offset + i * 5) % PEOPLE.length])
}

// ---- Whim highlights (the stories row) ----
export type Highlight = {
  id: string
  title: string // under the circle
  slides: number[] // photos, shown in order
  crew: Person[]
  headline: string // e.g. "6 strangers → 1 squad"
  quote: string
  quoteBy: Person
  event: string
  when: string
}

const story = (name: string) => {
  const photos: Record<string, number> = {
    'concert-crowd': require('../assets/images/home/stories/concert-crowd.jpg'),
    'concert-stage': require('../assets/images/home/stories/concert-stage.jpg'),
    'concert-confetti': require('../assets/images/home/stories/concert-confetti.jpg'),
    'sunset-hug': require('../assets/images/home/stories/sunset-hug.jpg'),
    'sunset-overlook': require('../assets/images/home/stories/sunset-overlook.jpg'),
    'brunch-table': require('../assets/images/home/stories/brunch-table.jpg'),
    'brunch-spread': require('../assets/images/home/stories/brunch-spread.jpg'),
    'brunch-coffee': require('../assets/images/home/stories/brunch-coffee.jpg'),
    'hoops-net': require('../assets/images/home/stories/hoops-net.jpg'),
    'hoops-crew': require('../assets/images/home/stories/hoops-crew.jpg'),
    'study-laugh': require('../assets/images/home/stories/study-laugh.jpg'),
    'hike-trail': require('../assets/images/home/stories/hike-trail.jpg'),
    'night-cheers': require('../assets/images/home/stories/night-cheers.jpg'),
    'night-drinks': require('../assets/images/home/stories/night-drinks.jpg'),
    'night-party': require('../assets/images/home/stories/night-party.jpg'),
    'openmic-stage': require('../assets/images/home/stories/openmic-stage.jpg'),
  }
  return photos[name]
}

export const HIGHLIGHTS: Highlight[] = [
  {
    id: 'concert',
    title: 'Concert crew',
    slides: [story('concert-crowd'), story('concert-stage'), story('concert-confetti')],
    crew: [p.jordan, p.mei, p.omar, p.sofia, p.leo, p.chloe],
    headline: '6 strangers → 1 squad',
    quote: 'Bought my ticket solo. Left with a group chat.',
    quoteBy: p.jordan,
    event: 'Indie night at Paradise Rock Club',
    when: '2 weeks ago',
  },
  {
    id: 'sunset',
    title: 'Sunset squad',
    slides: [story('sunset-hug'), story('sunset-overlook')],
    crew: [p.hannah, p.yuna, p.lena, p.sam],
    headline: '4 people, 1 sunset',
    quote: 'Someone posted "sunset on the Esplanade?" and we just... went.',
    quoteBy: p.hannah,
    event: 'Sunset walk on the Esplanade',
    when: '5 days ago',
  },
  {
    id: 'brunch',
    title: 'Brunch bunch',
    slides: [story('brunch-table'), story('brunch-spread'), story('brunch-coffee')],
    crew: [p.sofia, p.arjun, p.chloe, p.ethan, p.mei],
    headline: 'Now it’s every Sunday',
    quote: 'First brunch was a whim. Now we have a standing reservation.',
    quoteBy: p.sofia,
    event: 'Sunday brunch in the South End',
    when: '3 days ago',
  },
  {
    id: 'hoops',
    title: 'Pickup hoops',
    slides: [story('hoops-net'), story('hoops-crew')],
    crew: [p.omar, p.jordan, p.ethan, p.leo, p.arjun, p.sam, p.lena, p.yuna],
    headline: 'Needed 2. Got 5.',
    quote: 'Posted that we needed two more for full court. Five people showed up.',
    quoteBy: p.omar,
    event: 'Pickup at Carter Playground',
    when: 'Yesterday',
  },
  {
    id: 'night',
    title: 'Night out',
    slides: [story('night-cheers'), story('night-drinks'), story('night-party')],
    crew: [p.chloe, p.leo, p.yuna, p.sam, p.hannah, p.omar, p.mei],
    headline: '7 people, 0 plans, 1 great night',
    quote: 'None of us knew each other at 8pm. By midnight we had a group name.',
    quoteBy: p.chloe,
    event: 'Friday night in Fenway',
    when: '1 week ago',
  },
  {
    id: 'study',
    title: 'Finals grind',
    slides: [story('study-laugh')],
    crew: [p.arjun, p.lena, p.ethan],
    headline: 'Study buddies, unlocked',
    quote: 'Studied for three hours, laughed for two of them. Still got an A.',
    quoteBy: p.lena,
    event: 'Late study session at Snell',
    when: '4 days ago',
  },
  {
    id: 'hike',
    title: 'Blue Hills',
    slides: [story('hike-trail')],
    crew: [p.ethan, p.hannah, p.sam, p.yuna, p.leo],
    headline: '5 people, 1 summit',
    quote: 'Wanted to hike but none of my friends were up. Whim was.',
    quoteBy: p.ethan,
    event: 'Saturday hike at Blue Hills',
    when: '2 weeks ago',
  },
  {
    id: 'openmic',
    title: 'Open mic',
    slides: [story('openmic-stage')],
    crew: [p.leo, p.mei, p.sofia, p.jordan, p.chloe, p.arjun, p.omar, p.lena, p.sam],
    headline: '9 people cheering you on',
    quote: 'Went to perform alone. Ended up with my own cheering section.',
    quoteBy: p.leo,
    event: 'Open mic at the Lily Pad',
    when: '6 days ago',
  },
]

// ---- Squads forming now (small plans with a few open spots) ----
export type Squad = {
  id: string
  photo: number // thumbnail
  title: string
  where: string
  startsInMin: number
  category: string // one of SQUAD_MOODS
  host: Person
  crew: Person[] // people already in, including the host
  spots: number // total spots, including the host
}

export const SQUADS: Squad[] = [
  { id: 's1', photo: story('hoops-net'), title: 'Pickup basketball, need 2 more', where: 'Carter Playground', startsInMin: 25, category: 'Sports', host: p.jordan, crew: [p.jordan, p.omar, p.ethan], spots: 5 },
  { id: 's2', photo: story('study-laugh'), title: 'Midterm study sesh', where: 'Snell Library, 3rd floor', startsInMin: 10, category: 'Study', host: p.arjun, crew: [p.arjun, p.lena], spots: 5 },
  { id: 's3', photo: story('night-cheers'), title: 'Late-night ramen run', where: 'Chinatown', startsInMin: 40, category: 'Food', host: p.mei, crew: [p.mei, p.yuna], spots: 4 },
  { id: 's4', photo: story('brunch-coffee'), title: 'Coffee + co-working', where: 'Tatte, Fenway', startsInMin: 15, category: 'Coffee', host: p.sofia, crew: [p.sofia], spots: 3 },
  { id: 's5', photo: story('openmic-stage'), title: 'Jazz night, front row', where: 'Wally’s Cafe', startsInMin: 95, category: 'Music', host: p.leo, crew: [p.leo, p.chloe, p.sam], spots: 6 },
  { id: 's6', photo: story('sunset-overlook'), title: 'Sunset walk + photos', where: 'The Esplanade', startsInMin: 60, category: 'Outdoors', host: p.hannah, crew: [p.hannah, p.yuna, p.lena, p.sam], spots: 8 },
]

export const SQUAD_MOODS = ['All', 'Sports', 'Food', 'Coffee', 'Music', 'Outdoors', 'Study']

// ---- Header ticker ----
export const TICKER = [
  'Mei just joined a ramen run',
  'Jordan needs 2 more for pickup hoops',
  '38 squads formed this week',
  '3 people are heading to jazz night',
  'Sofia started a whim: coffee + co-working',
  '126 people looking for a crew',
]
