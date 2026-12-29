import { Redirect, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { colors } from '@/constants/theme';
import { useSession } from '@/context/SessionContext';

const HIGHLIGHTS = [
  {
    title: 'Scan IA de factures',
    copy: 'Photographie une facture : le carnet prépare le pré-remplissage, sans envoyer d’IA depuis le téléphone.',
  },
  {
    title: 'Score sur 100',
    copy: 'Une note lisible, façon enchères japonaises, avec double lecture : historique global et propriétaire actuel.',
  },
  {
    title: 'Export PDF revente',
    copy: 'Un dossier acheteur complémentaire à Carfax ou Histovec, centré sur les preuves d’entretien.',
  },
];

export default function WelcomeScreen() {
  const router = useRouter();
  const { user, enterDemo } = useSession();

  if (user) return <Redirect href="/vehicles" />;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.logo}>Carnet Méca</Text>
        <Text style={styles.hook}>
          Vos factures dorment dans une boîte à gants ; transformez-les en preuve de valeur à la revente.
        </Text>
        <Text style={styles.audience}>Pour les véhicules de plus de 10 ans et les youngtimers.</Text>

        {HIGHLIGHTS.map((item) => (
          <Card key={item.title}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardCopy}>{item.copy}</Text>
          </Card>
        ))}

        <View style={styles.actions}>
          <Button label="Se connecter" onPress={() => router.push('/login')} />
          <Button label="Créer un compte" variant="secondary" onPress={() => router.push('/signup')} />
          <Button
            label="Aperçu démo"
            variant="ghost"
            onPress={() => {
              enterDemo();
              router.replace('/vehicles');
            }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 24, gap: 14, paddingBottom: 40 },
  logo: { color: colors.ink, fontSize: 36, fontWeight: '800', letterSpacing: -0.8, marginTop: 12 },
  hook: { color: colors.ink, fontSize: 18, lineHeight: 26, fontWeight: '600' },
  audience: { color: colors.muted, fontSize: 14, marginBottom: 6 },
  cardTitle: { color: colors.accent, fontSize: 16, fontWeight: '800' },
  cardCopy: { color: colors.ink, fontSize: 14, lineHeight: 20 },
  actions: { gap: 10, marginTop: 8 },
});
