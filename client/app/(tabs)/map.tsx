// Map tab: Apple map centered on the user, with Eventbrite events as pins,
// a full-map heat wash, a blinking eye for the user that hops to the event you tap,
// and a half-screen sheet with the event's details (the tab bar hides while it's open).
// The moon button (top right) switches the map and its controls to dark mode, shared with Home.
import Ionicons from '@expo/vector-icons/Ionicons'
import * as Location from 'expo-location'
import { useFocusEffect, useNavigation } from 'expo-router'
import { setStatusBarStyle } from 'expo-status-bar'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View } from 'react-native'
import MapView, { AnimatedRegion, Circle, Marker, MarkerAnimated } from 'react-native-maps'
import EventSheet, { SHEET_HEIGHT, SheetState } from '../../components/map/EventSheet'
import EyeMarker from '../../components/map/EyeMarker'
import { useDarkMode } from '../../context/DarkModeContext'
import { fetchFeaturedEvents } from '../../lib/eventbrite'
import { FeedEvent } from '../../lib/mockFeedEvents'
import { BUSY_AREAS, makeCrowdAt, makeMockPeople, Point } from '../../lib/mockMapData'
import { colors, homeColors, homeDarkColors, homeFonts } from '../../lib/theme'

// The animated marker's TypeScript types are stricter than what it accepts at runtime.
const AnimatedMarker = MarkerAnimated as any

const CONTROL_HEIGHT = 42 // the top pills

const TEAL = '#0F7C7A'
const CREAM = '#F7EBCB'

// Heat color: coral, as red, green, blue numbers.
const HEAT_RGB = '232, 93, 74'

const DISTANCE_OPTIONS = [1, 5, 10]

// How zoomed in the map is. Smaller = closer in.
const ZOOM_FACTOR = 0.9

// When you tap an event: how close to zoom in, and how far down the top controls reach.
const EVENT_ZOOM = 0.012
const CONTROLS_BOTTOM = 115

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
  const navigation = useNavigation()
  const { dark, toggle: toggleDark } = useDarkMode()
  const insets = useSafeAreaInsets()
  // Home's colors, so the controls match the rest of the app in light and dark mode.
  const c = dark ? homeDarkColors : homeColors
  const surface = { backgroundColor: dark ? c.paper : 'rgba(255,251,239,0.94)', borderColor: c.frostedBorder }

  // Light status bar text over the dark map; back to the system default when you leave.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle(dark ? 'light' : 'dark')
      return () => setStatusBarStyle('auto')
    }, [dark])
  )
  const [showHeat, setShowHeat] = useState(true)
  const [miles, setMiles] = useState(5)
  const [userLocation, setUserLocation] = useState<Point | null>(null)
  const [initialRegion, setInitialRegion] = useState<typeof FALLBACK_REGION | null>(null)
  const [crowds, setCrowds] = useState<Crowd[]>([])
  const [events, setEvents] = useState<FeedEvent[]>([])
  const [selectedEvent, setSelectedEvent] = useState<FeedEvent | null>(null)
  const [sheet, setSheet] = useState<SheetState>('closed')
  const [mapSize, setMapSize] = useState({ width: 0, height: 0 })
  // The eye's position on the map (animatable), and a counter that makes it double-blink when it lands.
  const [eyeCoord, setEyeCoord] = useState<AnimatedRegion | null>(null)
  const [eyeLanded, setEyeLanded] = useState(0)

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
      setEyeCoord(new AnimatedRegion({ ...here, latitudeDelta: 0, longitudeDelta: 0 }))
      setInitialRegion(regionForRadius(here, miles))
            // FAKE people: the crowds around you, plus extra busy areas (Downtown Crossing, Newbury St).
      const extraPeople = BUSY_AREAS.flatMap((area) => makeCrowdAt(area, area.size))
      setCrowds(makeCrowds([...makeMockPeople(here), ...extraPeople])) // FAKE people (see lib/mockMapData.ts)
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

  // Zoom to an event and place it in the middle of the space above the sheet.
  function focusEvent(event: FeedEvent) {
    const { width, height } = mapSize
    if (!width || !height) return
    const latitudeDelta = EVENT_ZOOM
    const longitudeDelta = latitudeDelta / Math.cos((event.latitude! * Math.PI) / 180)

    // The phone screen is taller than it is wide, so the map actually shows more
    // latitude top-to-bottom than latitudeDelta. This is the real top-to-bottom span.
    const visibleLatitudeSpan = latitudeDelta * (height / width)

    // Where the sheet's top edge will be, and the middle of the visible map above it.
    const sheetTop = height - SHEET_HEIGHT
    const targetY = (CONTROLS_BOTTOM + sheetTop) / 2

    // Shift the map's center down so the event appears at targetY instead of the screen's middle.
    const pixelsAboveCenter = height / 2 - targetY
    const latitudeShift = (pixelsAboveCenter / height) * visibleLatitudeSpan

    mapRef.current?.animateToRegion(
      {
        latitude: event.latitude! - latitudeShift,
        longitude: event.longitude!,
        latitudeDelta,
        longitudeDelta,
      },
      450
    )
  }

  // Glide the eye to a spot on the map, then double-blink when it lands.
  function moveEye(to: Point) {
    if (!eyeCoord) return
    eyeCoord
      .timing({
        latitude: to.latitude,
        longitude: to.longitude,
        latitudeDelta: 0,
        longitudeDelta: 0,
        duration: 550,
        useNativeDriver: false,
        toValue: 0,
      } as any)
      .start(() => setEyeLanded((count) => count + 1))
  }

  // When the sheet fully closes, send the eye back home to your real location.
  useEffect(() => {
    if (sheet === 'closed' && userLocation) moveEye(userLocation)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet])

  // Hide the bottom tab bar while the sheet is open; bring it back when it closes.
  useEffect(() => {
    navigation.setOptions({ tabBarStyle: sheet === 'closed' ? undefined : { display: 'none' } } as any)
  }, [sheet, navigation])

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
        userInterfaceStyle={dark ? 'dark' : 'light'}
        onLayout={(e) => setMapSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
        onPress={(e) => {
          // Tapping empty map closes the sheet (taps on pins are ignored here).
          if (e.nativeEvent.action !== 'marker-press' && sheet !== 'closed') setSheet('closed')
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
              zIndex={isSelected ? 2 : 1}
              onPress={() => {
                setSelectedEvent(event)
                setSheet('half')
                focusEvent(event)
                moveEye({ latitude: event.latitude!, longitude: event.longitude! })
              }}
              accessibilityLabel={event.title}
            >
              <View style={[styles.oval, isSelected && styles.ovalSelected]} />
            </Marker>
          )
        })}

        {/* Your real location: a small teal dot, shown while the eye is off visiting an event. */}
        {userLocation && sheet !== 'closed' && (
          <Marker key="home" coordinate={userLocation} anchor={{ x: 0.5, y: 0.5 }} zIndex={1}>
            <View style={styles.homeDot} />
          </Marker>
        )}

        {/* You: the blinking eye. It glides to the event you tap and back home when you close it.
            Its zIndex goes up each time it lands, so the map always redraws it on top of the oval. */}
        {eyeCoord && (
          <AnimatedMarker
            key="you"
            coordinate={eyeCoord as any}
            anchor={{ x: 0.5, y: 0.55 }}
            tracksViewChanges
            zIndex={1000 + eyeLanded}
          >
            <EyeMarker landedAt={eyeLanded} />
          </AnimatedMarker>
        )}
      </MapView>

      {/* Top controls: distance picker (left), Heat switch and dark mode button (right). */}
      <View style={[styles.controls, { top: insets.top + 8 }]} pointerEvents="box-none">
        <View style={[styles.pill, styles.distancePicker, surface]}>
          {DISTANCE_OPTIONS.map((option) => {
            const isActive = option === miles
            return (
              <Pressable
                key={option}
                onPress={() => chooseDistance(option)}
                style={[styles.distanceOption, isActive && { backgroundColor: c.brown }]}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={`Show events within ${option} miles`}
              >
                <Text style={[styles.distanceText, { color: isActive ? c.brownText : c.muted }]}>{option} mi</Text>
              </Pressable>
            )
          })}
        </View>

        <View style={styles.right}>
          <View style={[styles.pill, styles.heatControl, surface]}>
            <Text style={[styles.heatLabel, { color: c.ink }]}>Heat</Text>
            <Switch
              value={showHeat}
              onValueChange={setShowHeat}
              trackColor={{ true: c.green, false: c.line }}
              thumbColor={c.brownText}
              ios_backgroundColor={c.line}
              style={styles.switch}
            />
          </View>

          <Pressable
            onPress={toggleDark}
            style={({ pressed }) => [styles.pill, styles.modeButton, surface, pressed && styles.pressed]}
            accessibilityRole="switch"
            accessibilityLabel="Dark mode"
            accessibilityState={{ checked: dark }}
          >
            <Ionicons name={dark ? 'sunny' : 'moon'} size={18} color={dark ? c.butter : c.ink} />
          </Pressable>
        </View>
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
  homeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: TEAL,
    borderWidth: 2,
    borderColor: CREAM,
  },

  // Top controls: rounded frosted pills with a soft shadow, like the You tab's buttons.
  controls: {
    position: 'absolute',
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: {
    height: CONTROL_HEIGHT,
    borderRadius: CONTROL_HEIGHT / 2,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOpacity: 0.14,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  distancePicker: { flexDirection: 'row', alignItems: 'center', padding: 4, gap: 2 },
  distanceOption: { height: CONTROL_HEIGHT - 10, paddingHorizontal: 12, borderRadius: 999, justifyContent: 'center' },
  distanceText: { fontFamily: homeFonts.label, fontSize: 12, letterSpacing: 0.5 },
  heatControl: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 14, paddingRight: 6 },
  heatLabel: { fontFamily: homeFonts.label, fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase' },
  switch: { transform: [{ scale: 0.8 }] },
  modeButton: { width: CONTROL_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.7 },
})