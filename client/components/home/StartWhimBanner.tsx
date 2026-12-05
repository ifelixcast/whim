// Bottom of the Home tab: a nudge to post your own whim, opening the New whim screen.
// A brown card taped to the page, like the You tab's rank bubble and Edit profile button.
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { StyleSheet, Text, View } from 'react-native'
import { crewFor } from '../../lib/mockHomeData'
import { homeColors, homeFonts } from '../../lib/theme'
import AvatarStack from './AvatarStack'
import InkButton from './InkButton'
import { HOME_PAD } from './SectionHeader'

export default function StartWhimBanner() {
  return (
    <View style={styles.wrap}>
      <View style={styles.card}>
        <Image
          source={require('../../assets/images/scrapbook/scrap-tape-kraft.svg')}
          style={styles.tape}
          contentFit="fill"
        />
        <AvatarStack people={crewFor(2, 6)} size={30} max={5} ring={homeColors.brown} />
        <Text style={styles.title}>Got a whim?</Text>
        <Text style={styles.body}>Post it and see who’s down. You don’t need a plan, just the idea.</Text>
        <InkButton label="Start a whim" variant="secondary" onPress={() => router.push('/create')} style={styles.button} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: HOME_PAD, paddingTop: 40 },
  card: {
    backgroundColor: homeColors.brown,
    borderRadius: 26,
    padding: 22,
    paddingTop: 26,
    shadowColor: homeColors.brown,
    shadowOpacity: 0.3,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  tape: {
    position: 'absolute',
    top: -11,
    left: 24,
    width: 96,
    height: 24,
    transform: [{ rotate: '-5deg' }],
  },
  title: { color: homeColors.brownText, fontFamily: homeFonts.display, fontSize: 24, lineHeight: 31, marginTop: 14 },
  body: { color: homeColors.brownSecondary, fontFamily: homeFonts.regular, fontSize: 15, lineHeight: 21, marginTop: 4 },
  button: { marginTop: 18 },
})
