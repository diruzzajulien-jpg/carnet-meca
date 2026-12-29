import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { MARKET_HINTS, MARKET_LABELS } from '@/constants/market';
import { colors } from '@/constants/theme';
import { useSession } from '@/context/SessionContext';
import { useSettings } from '@/context/SettingsContext';
import type { Currency, Market } from '@/types/carnet';

const MARKETS: Market[] = ['FR_EU', 'QC_CA'];
const CURRENCIES: Currency[] = ['EUR', 'CAD'];

export default function SettingsScreen() {
  const router = useRouter();
  const { user, signOut } = useSession();
  const settings = useSettings();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Card>
        <Text style={styles.title}>Marché</Text>
        <View style={styles.wrap}>
          {MARKETS.map((item) => (
            <Chip
              key={item}
              label={`${MARKET_LABELS[item]} · ${MARKET_HINTS[item]}`}
              selected={settings.market === item}
              onPress={() => settings.setMarket(item)}
            />
          ))}
        </View>
      </Card>

      <Card>
        <Text style={styles.title}>Unités</Text>
        <Text style={styles.meta}>Distance : {settings.distanceUnit}</Text>
        <Text style={styles.meta}>Volume : {settings.volumeUnit}</Text>
        <View style={styles.wrap}>
          {CURRENCIES.map((item) => (
            <Chip key={item} label={item === 'EUR' ? 'EUR €' : 'CAD $'} selected={settings.currency === item} onPress={() => settings.setCurrency(item)} />
          ))}
        </View>
      </Card>

      <Card>
        <Text style={styles.title}>Confidentialité</Text>
        <Text style={styles.meta}>
          En V2, le carnet de démonstration reste sur l’appareil. Aucune facture n’est envoyée à un service d’IA depuis le téléphone.
        </Text>
        <Chip
          label={settings.privacyAccepted ? 'Préférence enregistrée' : 'J’ai lu cette notice'}
          selected={settings.privacyAccepted}
          onPress={() => settings.setPrivacyAccepted(!settings.privacyAccepted)}
        />
      </Card>

      <Card>
        <Text style={styles.title}>Session</Text>
        <Text style={styles.meta}>
          {user?.displayName} · {user?.mode === 'demo' ? 'Aperçu démo' : user?.email}
        </Text>
      </Card>

      <Button
        label="Déconnexion"
        variant="secondary"
        onPress={() => {
          signOut();
          router.replace('/');
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  title: { color: colors.ink, fontWeight: '700', fontSize: 16 },
  meta: { color: colors.muted, lineHeight: 20 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
});
