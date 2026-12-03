// Map tab: Apple map centered on the user, with Eventbrite events as pins,
// a full-map heat wash, a blinking eye for the user, and a half-screen sheet when a pin is tapped.
import * as Location from 'expo-location'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View } from 'react-native'
import MapView, { Circle, Marker } from 'react-native-maps'
import EventSheet, { SheetState } from '../../components/map/EventSheet'
import EyeMarker from '../../components/map/EyeMarker'
import { fetchFeaturedEvents } from '../../lib/eventbrite'
import { FeedEvent } from '../../lib/mockFeedEvents'
import { makeMockPeople, Point } from '../../lib/mockMapData'
import { colors } from '../../lib/theme'

const TEAL = '#0F7C7A'
const PAPER = '#F3F5F1'
const CREAM = '#F7EBCB'
const SHEET = '#FAFBF8'
const INK = '#14303A'
const MUTED = '#4E6670'
const LINE = '#D5DDD9'

// Heat color: coral, as red, green, blue numbers.
const HEAT_RGB = '232, 93, 74'

const DISTANCE_OPTIONS = [1, 5, 10]

// How zoomed in the map is. Smaller = closer in.
const ZOOM_FACTOR = 0.9

// HEAT SETTINGS
const WASH_OPACITY = 0.0 // light tint over the whole map
const WASH_RADIUS_METERS = 50_000
const CROWD_RADIUS_METERS = 350 // people this close together count as one crowd
const GLOW_LAYERS = 28 // more = smoother fade
const GLOW_BASE_SIZE = 600 // meters
const GLOW_GROWTH = 110 // how much bigger a glow gets as its crowd grows
const GLOW_MIN_OPACITY = 0.03 // each layer, smallest crowd
const GLOW_EXTRA_OPACITY = 0.045 // added for the biggest crowd

// Used only if the user says no to location: a zoomed-out view of the US.
const FALLBACK_REGION = {
  latitude: 39.5,
  longitude: -98.35,
  latitudeDelta: 30,
  longitudeDelta: 30,
}

type Crowd = { center: Point; count: number }

// How far to zoom for a given distance setting.
function regionForRadius(center: Point, miles: number) {
  const latitudeDelta = (miles * ZOOM_FACTOR) / 69 // about 69 miles per degree of latitude
  const longitudeDelta = latitudeDelta / Math.cos((center.latitude * Math.PI) / 180)
  return { ...center, latitudeDelta, longitudeDelta }
}

// Rough distance between two points, in meters (fine for short distances).
function metersBetween(a: Point, b: Point) {
  const dLat = (a.latitude - b.latitude) * 111_000
  const dLng = (a.longitude - b.longitude) * 111_000 * Math.cos((a.latitude * Math.PI) / 180)
  return Math.sqrt(dLat * dLat + dLng * dLng)
}

// Group nearby people into crowds.
function makeCrowds(people: Point[]): Crowd[] {
  const crowds: Crowd[] = []
  for (const person of people) {
    const nearby = crowds.find((crowd) => metersBetween(crowd.center, person) < CROWD_RADIUS_METERS)
    if (nearby) {
      nearby.count += 1
      nearby.center = {
        latitude: nearby.center.latitude + (person.latitude - nearby.center.latitude) / nearby.count,
        longitude: nearby.center.longitude + (person.longitude - nearby.center.longitude) / nearby.count,
      }
    } else {
      crowds.push({ center: person, count: 1 })
    }
  }
  return crowds.filter((crowd) => crowd.count >= 3)
}

export default function MapScreen() {
  const mapRef = useRef<MapView>(null)
  const [showHeat, setShowHeat] = useState(true)
  const [miles, setMiles] = useState(5)
  const [userLocation, setUserLocation] = useState<Point | null>(null)
  const [initialRegion, setInitialRegion] = useState<typeof FALLBACK_REGION | null>(null)
  const [crowds, setCrowds] = useState<Crowd[]>([])
  const [events, setEvents] = useState<FeedEvent[]>([])
  const [selectedEvent, setSelectedEvent] = useState<FeedEvent | null>(null)
  const [sheet, setSheet] = useState<SheetState>('closed')

  // When the screen opens: ask for location, center the map, load events and heat.
  useEffect(() => {
    async function centerOnUser() {
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (status !== 'granted') {
        setInitialRegion(FALLBACK_REGION)
        return
      }
      // Use the last known location first (instant), then fall back to a fresh one.
      const position =
        (await Location.getLastKnownPositionAsync()) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }))
      const here = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      }
      setUserLocation(here)
      setInitialRegion(regionForRadius(here, miles))
      setCrowds(makeCrowds(makeMockPeople(here))) // FAKE people (see lib/mockMapData.ts)
    }
    centerOnUser()

    // Real events from Eventbrite. Online events (no venue location) are skipped.
    fetchFeaturedEvents()
      .then((loaded) => setEvents(loaded.filter((e) => e.latitude && e.longitude)))
      .catch((error) => console.warn('Eventbrite load failed:', error))
  }, [])

  // Pick a distance: update it and zoom the map to fit.
  function chooseDistance(newMiles: number) {
    setMiles(newMiles)
    if (userLocation) {
      mapRef.current?.animateToRegion(regionForRadius(userLocation, newMiles), 400)
    }
  }

  // Show a spinner until we know where to center.
  if (!initialRegion) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator />
      </View>
    )
  }

  const biggestCrowd = Math.max(1, ...crowds.map((crowd) => crowd.count))

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={initialRegion}
        onPress={(e) => {
          // Tapping empty map shrinks the sheet to its title bar (taps on pins are ignored here).
          if (e.nativeEvent.action !== 'marker-press' && sheet === 'half') setSheet('bar')
        }}
      >
        {/* Heat, part 1: a light tint over the whole map */}
        {userLocation && (
          <Circle
            key="wash"
            center={userLocation}
            radius={WASH_RADIUS_METERS}
            fillColor={showHeat ? `rgba(${HEAT_RGB}, ${WASH_OPACITY})` : 'transparent'}
            strokeColor="transparent"
            strokeWidth={0}
          />
        )}

        {/* Heat, part 2: deeper color around busy areas.
            Circles always stay on the map; when Heat is off they just turn invisible. */}
        {crowds.flatMap((crowd, crowdIndex) => {
          const strength = crowd.count / biggestCrowd // 0 to 1
          const outerRadius = GLOW_BASE_SIZE + Math.sqrt(crowd.count) * GLOW_GROWTH
          const layerOpacity = GLOW_MIN_OPACITY + strength * GLOW_EXTRA_OPACITY
          return Array.from({ length: GLOW_LAYERS }, (_, layer) => {
            const step = layer / GLOW_LAYERS // 0 (outside) to almost 1 (center)
            return (
              <Circle
                key={`glow-${crowdIndex}-${layer}`}
                center={crowd.center}
                radius={outerRadius * (1 - step) * (1 - step)}
                fillColor={showHeat ? `rgba(${HEAT_RGB}, ${layerOpacity})` : 'transparent'}
                strokeColor="transparent"
                strokeWidth={0}
              />
            )
          })
        })}

        {/* Event pins: teal ovals at each event's real venue. The selected one is bigger. */}
        {events.map((event) => {
          const isSelected = selectedEvent?.id === event.id && sheet !== 'closed'
          return (
            <Marker
              key={event.id}
              coordinate={{ latitude: event.latitude!, longitude: event.longitude! }}
              anchor={{ x: 0.5, y: 0.5 }}
              onPress={() => {
                setSelectedEvent(event)
                setSheet('half')
              }}
              accessibilityLabel={event.title}
            >
              <View style={[styles.oval, isSelected && styles.ovalSelected]} />
            </Marker>
          )
        })}

        {/* You: the blinking eye. tracksViewChanges keeps its animation running on the map. */}
        {userLocation && (
          <Marker key="you" coordinate={userLocation} anchor={{ x: 0.5, y: 0.55 }} tracksViewChanges>
            <EyeMarker />
          </Marker>
        )}
      </MapView>

      {/* Distance picker (top left) */}
      <View style={styles.distancePicker}>
        {DISTANCE_OPTIONS.map((option) => {
          const isActive = option === miles
          return (
            <Pressable
              key={option}
              onPress={() => chooseDistance(option)}
              style={[styles.distanceOption, isActive && styles.distanceOptionActive]}
              accessibilityLabel={`Show events within ${option} miles`}
            >
              <Text style={[styles.distanceText, isActive && styles.distanceTextActive]}>
                {option} mi
              </Text>
            </Pressable>
          )
        })}
      </View>

      {/* Heat switch (top right) */}
      <View style={styles.heatControl}>
        <Text style={styles.heatLabel}>Heat</Text>
        <Switch
          value={showHeat}
          onValueChange={setShowHeat}
          trackColor={{ true: TEAL, false: LINE }}
        />
      </View>

      {/* Half-screen event sheet */}
      <EventSheet event={selectedEvent} state={sheet} onStateChange={setSheet} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  map: { flex: 1 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },

  oval: {
    width: 34,
    height: 21,
    borderRadius: 999,
    backgroundColor: TEAL,
    borderWidth: 2.5,
    borderColor: CREAM,
  },
  ovalSelected: { width: 44, height: 27 },

  distancePicker: {
    position: 'absolute',
    top: 60,
    left: 12,
    flexDirection: 'row',
    backgroundColor: SHEET,
    borderColor: LINE,
    borderWidth: 1,
    borderRadius: 3,
    padding: 3,
  },
  distanceOption: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: 2 },
  distanceOptionActive: { backgroundColor: INK },
  distanceText: { color: MUTED, fontSize: 13, fontWeight: '500' },
  distanceTextActive: { color: PAPER, fontWeight: '600' },

  heatControl: {
    position: 'absolute',
    top: 60,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: SHEET,
    borderColor: LINE,
    borderWidth: 1,
    borderRadius: 3,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  heatLabel: { color: INK, fontSize: 13, fontWeight: '500' },
})