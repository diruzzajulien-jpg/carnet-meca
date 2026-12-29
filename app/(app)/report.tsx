import { ScrollView, StyleSheet, Text } from 'react-native';

import { EmptyVehicle } from '@/components/EmptyVehicle';
import { Card } from '@/components/ui/Card';
import { MARKET_LABELS } from '@/constants/market';
import { colors } from '@/constants/theme';
import { useGarage } from '@/context/GarageContext';
import { computeRigourScores } from '@/services/scoreEngine';
import { formatKm, todayIso } from '@/utils/dates';

export default function ReportScreen() {
  const { activeVehicle, schedules, interventions, legalRecords } = useGarage();
  if (!activeVehicle) return <EmptyVehicle message="Sélectionne un véhicule pour préparer le rapport acheteur." />;

  const score = computeRigourScores({
    vehicle: activeVehicle,
    schedules,
    interventions,
    legalRecords,
    asOf: todayIso(),
  });
  const done = interventions.filter((item) => item.vehicleId === activeVehicle.id);
  const legalHint = activeVehicle.market === 'FR_EU' ? 'Complément Histovec / CT / Crit’Air' : 'Complément Carfax / inspection';

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.lead}>Aperçu du dossier de revente. L’export PDF fichier viendra dans une prochaine itération.</Text>
      <Card>
        <Text style={styles.title}>
          {activeVehicle.make} {activeVehicle.model} · {activeVehicle.year}
        </Text>
        <Text style={styles.meta}>{MARKET_LABELS[activeVehicle.market]}</Text>
        <Text style={styles.meta}>{formatKm(activeVehicle.currentOdometerKm)}</Text>
        <Text style={styles.meta}>{legalHint}</Text>
      </Card>
      <Card>
        <Text style={styles.title}>Notes</Text>
        <Text style={styles.meta}>
          Global {score.globalScore ?? 'N/A'} · {score.globalGrade}
        </Text>
        <Text style={styles.meta}>
          Propriétaire actuel {score.currentOwnerScore ?? 'N/A'} · {score.currentOwnerGrade}
        </Text>
      </Card>
      <Card>
        <Text style={styles.title}>Preuves</Text>
        <Text style={styles.meta}>{done.length} entretien{done.length > 1 ? 's' : ''} dans le carnet</Text>
        <Text style={styles.meta}>
          {legalRecords.filter((item) => item.vehicleId === activeVehicle.id).length} document
          {legalRecords.filter((item) => item.vehicleId === activeVehicle.id).length > 1 ? 's' : ''} légaux
        </Text>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  lead: { color: colors.muted, lineHeight: 20 },
  title: { color: colors.ink, fontWeight: '700', fontSize: 16 },
  meta: { color: colors.muted, lineHeight: 20 },
});
