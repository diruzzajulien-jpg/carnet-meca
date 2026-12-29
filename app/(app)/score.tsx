import { ScrollView, StyleSheet, Text } from 'react-native';

import { EmptyVehicle } from '@/components/EmptyVehicle';
import { ScoreBoard } from '@/components/score/ScoreBoard';
import { colors } from '@/constants/theme';
import { useGarage } from '@/context/GarageContext';
import { computeRigourScores, ScoreInputError } from '@/services/scoreEngine';
import { todayIso } from '@/utils/dates';

export default function ScoreScreen() {
  const { activeVehicle, schedules, interventions, legalRecords } = useGarage();
  if (!activeVehicle) return <EmptyVehicle message="Ajoute un véhicule pour calculer la note Carnet Méca." />;

  try {
    const score = computeRigourScores({
      vehicle: activeVehicle,
      schedules,
      interventions,
      legalRecords,
      asOf: todayIso(),
    });
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.lead}>
          {activeVehicle.make} {activeVehicle.model} · double lecture sur 100, grades A+ / A / B / C.
        </Text>
        <ScoreBoard score={score} />
      </ScrollView>
    );
  } catch (error) {
    const message = error instanceof ScoreInputError ? error.message : 'Impossible de calculer le score.';
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.error}>{message}</Text>
      </ScrollView>
    );
  }
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  lead: { color: colors.muted, lineHeight: 20 },
  error: { color: colors.danger },
});
