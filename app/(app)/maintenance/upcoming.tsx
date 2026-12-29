import { ScrollView, StyleSheet, Text } from 'react-native';

import { EmptyVehicle } from '@/components/EmptyVehicle';
import { Card } from '@/components/ui/Card';
import { colors } from '@/constants/theme';
import { useGarage } from '@/context/GarageContext';
import { listUpcoming } from '@/services/upcoming';
import { formatKm, todayIso } from '@/utils/dates';

export default function UpcomingMaintenanceScreen() {
  const { activeVehicle, schedules, interventions } = useGarage();
  if (!activeVehicle) return <EmptyVehicle message="Aucun véhicule actif." />;

  const items = listUpcoming(activeVehicle, schedules, interventions, todayIso());

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.lead}>Échéances calculées à partir du dernier entretien lié, sans barème constructeur.</Text>
      {items.map((item) => (
        <Card key={item.schedule.id} style={item.overdue ? styles.overdue : undefined}>
          <Text style={styles.title}>{item.schedule.label}</Text>
          <Text style={styles.meta}>
            {item.dueOn ? `Avant le ${item.dueOn}` : 'Pas d’échéance calendaire'}
            {item.dueKm ? ` · ${formatKm(item.dueKm)}` : ''}
          </Text>
          <Text style={item.overdue ? styles.late : styles.ok}>{item.overdue ? 'En retard ou à faire' : 'À venir'}</Text>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  lead: { color: colors.muted, lineHeight: 20 },
  title: { color: colors.ink, fontWeight: '700', fontSize: 16 },
  meta: { color: colors.muted },
  overdue: { borderColor: colors.danger },
  late: { color: colors.danger, fontWeight: '700' },
  ok: { color: colors.accent, fontWeight: '700' },
});
