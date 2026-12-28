import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.body}>
        <Text style={styles.kicker}>Suivi d’entretien vérifiable</Text>
        <Text style={styles.title}>Deux marchés, un carnet.</Text>
        <Text style={styles.copy}>
          France / Europe et Québec / Canada. Le score de rigueur se calcule à part pour
          l’historique complet et pour le propriétaire actuel.
        </Text>
        <Link href="/vehicle/new" asChild>
          <Pressable style={styles.button}>
            <Text style={styles.buttonLabel}>Ajouter un véhicule</Text>
          </Pressable>
        </Link>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F1EA' },
  body: { flex: 1, padding: 24, gap: 16, justifyContent: 'center' },
  kicker: {
    color: '#0F6E56',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  title: { color: '#1C1915', fontSize: 36, fontWeight: '700', letterSpacing: -0.8 },
  copy: { color: '#4A453C', fontSize: 16, lineHeight: 24 },
  button: {
    marginTop: 8,
    backgroundColor: '#1C1915',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  buttonLabel: { color: '#F4F1EA', fontSize: 16, fontWeight: '700' },
});
