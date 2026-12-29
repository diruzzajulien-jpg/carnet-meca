import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { MARKET_LABELS, USAGE_LABELS } from '@/constants/market';
import { colors } from '@/constants/theme';
import { useGarage } from '@/context/GarageContext';
import { formatKm } from '@/utils/dates';

export default function VehiclesScreen() {
  const router = useRouter();
  const { vehicles, activeVehicleId, setActiveVehicleId } = useGarage();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.lead}>Choisis le véhicule actif. Le menu de gauche suit cette sélection.</Text>
      {vehicles.map((vehicle) => {
        const selected = vehicle.id === activeVehicleId;
        return (
          <Pressable key={vehicle.id} onPress={() => setActiveVehicleId(vehicle.id)}>
            <Card style={selected ? styles.selected : undefined}>
              <Text style={styles.title}>
                {vehicle.make} {vehicle.model} · {vehicle.year}
              </Text>
              <Text style={styles.meta}>
                {MARKET_LABELS[vehicle.market]} · {formatKm(vehicle.currentOdometerKm)}
              </Text>
              <Text style={styles.meta}>
                {vehicle.powertrainLabel ?? 'Motorisation non renseignée'} · {USAGE_LABELS[vehicle.usageCondition]}
              </Text>
              {selected ? <Text style={styles.active}>Véhicule actif</Text> : null}
            </Card>
          </Pressable>
        );
      })}
      {vehicles.length === 0 ? <Text style={styles.lead}>Aucun véhicule pour l’instant.</Text> : null}
      <Button label="Ajouter un véhicule" onPress={() => router.push('/vehicle/new')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  lead: { color: colors.muted, lineHeight: 20 },
  title: { color: colors.ink, fontSize: 18, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 14 },
  active: { color: colors.accent, fontWeight: '700', marginTop: 4 },
  selected: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
});
