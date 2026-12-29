import { ScrollView, StyleSheet, Text } from 'react-native';

import { EmptyVehicle } from '@/components/EmptyVehicle';
import { Card } from '@/components/ui/Card';
import { colors } from '@/constants/theme';
import { useGarage } from '@/context/GarageContext';
import { formatKm, formatMoney } from '@/utils/dates';

const EVIDENCE_LABEL: Record<string, string> = {
  dealer_invoice: 'Facture concessionnaire',
  independent_invoice: 'Facture indépendant',
  diy_documented: 'DIY documenté',
  diy_parts: 'DIY pièces',
  declarative: 'Déclaratif',
};

export default function DoneMaintenanceScreen() {
  const { activeVehicle, interventions } = useGarage();
  if (!activeVehicle) return <EmptyVehicle message="Aucun véhicule actif." />;

  const rows = interventions
    .filter((item) => item.vehicleId === activeVehicle.id)
    .slice()
    .sort((left, right) => right.performedOn.localeCompare(left.performedOn));

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.lead}>
        {activeVehicle.make} {activeVehicle.model} · {rows.length} intervention{rows.length > 1 ? 's' : ''}
      </Text>
      {rows.map((item) => (
        <Card key={item.id}>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.meta}>
            {item.performedOn} · {formatKm(item.odometerKm)} · {item.ownerScope === 'current' ? 'Propriétaire actuel' : 'Historique précédent'}
          </Text>
          <Text style={styles.meta}>
            {EVIDENCE_LABEL[item.evidenceLevel]} · {formatMoney(item.amountCents, item.currency ?? (activeVehicle.market === 'FR_EU' ? 'EUR' : 'CAD'))}
          </Text>
        </Card>
      ))}
      {rows.length === 0 ? <Text style={styles.meta}>Aucun entretien enregistré.</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  lead: { color: colors.muted },
  title: { color: colors.ink, fontWeight: '700', fontSize: 16 },
  meta: { color: colors.muted, lineHeight: 20 },
});
