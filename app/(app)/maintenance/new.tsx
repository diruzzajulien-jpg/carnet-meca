import { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { EmptyVehicle } from '@/components/EmptyVehicle';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Field } from '@/components/ui/Field';
import { colors } from '@/constants/theme';
import { useGarage } from '@/context/GarageContext';
import { useSettings } from '@/context/SettingsContext';
import { simulatedInvoiceScan, type InvoiceScanResult } from '@/services/invoiceScan';
import type { EvidenceLevel } from '@/types/carnet';
import { isIsoDate, todayIso } from '@/utils/dates';

const EVIDENCE: { id: EvidenceLevel; label: string }[] = [
  { id: 'dealer_invoice', label: 'Facture concessionnaire' },
  { id: 'independent_invoice', label: 'Facture indépendant' },
  { id: 'diy_documented', label: 'DIY documenté' },
  { id: 'diy_parts', label: 'DIY pièces seules' },
  { id: 'declarative', label: 'Déclaratif' },
];

export default function NewMaintenanceScreen() {
  const { activeVehicle, schedules, addIntervention } = useGarage();
  const { currency } = useSettings();
  const [title, setTitle] = useState('');
  const [performedOn, setPerformedOn] = useState(todayIso());
  const [odometerKm, setOdometerKm] = useState(activeVehicle ? String(activeVehicle.currentOdometerKm) : '');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [scheduleId, setScheduleId] = useState<string | undefined>();
  const [evidence, setEvidence] = useState<EvidenceLevel>('independent_invoice');
  const [scan, setScan] = useState<InvoiceScanResult | null>(null);
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const vehicleSchedules = useMemo(
    () => schedules.filter((item) => item.vehicleId === activeVehicle?.id),
    [activeVehicle?.id, schedules],
  );

  if (!activeVehicle) {
    return <EmptyVehicle message="Ajoute un véhicule avant d’enregistrer un entretien." />;
  }

  async function runScan() {
    setScanning(true);
    setMessage(null);
    try {
      const result = await simulatedInvoiceScan.scanInvoice('demo://facture-locale');
      setScan(result);
      if (result.performedOn) setPerformedOn(result.performedOn);
      if (result.odometerKm) setOdometerKm(String(result.odometerKm));
      if (result.amountCents) setAmount(String(result.amountCents / 100));
      if (result.lines[0]?.label) setTitle(result.lines.map((line) => line.label).join(' · '));
      if (result.suggestedEvidenceLevel) setEvidence(result.suggestedEvidenceLevel);
      if (result.vendorName) setNotes(`Prestataire : ${result.vendorName}. Simulation locale, Edge Function non branchée.`);
    } finally {
      setScanning(false);
    }
  }

  function submit() {
    if (!activeVehicle) return;
    const km = Number(odometerKm.replace(/\s/g, ''));
    const parsedAmount = amount.trim() === '' ? undefined : Math.round(Number(amount.replace(',', '.')) * 100);
    if (title.trim().length < 2) {
      setMessage('Indique le titre de l’entretien.');
      return;
    }
    if (!isIsoDate(performedOn)) {
      setMessage('Date au format AAAA-MM-JJ.');
      return;
    }
    if (!Number.isInteger(km) || km < 0) {
      setMessage('Kilométrage invalide.');
      return;
    }
    addIntervention({
      scheduleId,
      performedOn,
      odometerKm: km,
      evidenceLevel: evidence,
      ownerScope: performedOn >= activeVehicle.purchasedOn ? 'current' : 'previous',
      isPreventive: true,
      title: title.trim(),
      notes: notes.trim() || undefined,
      amountCents: parsedAmount,
      currency,
      oemCode: null,
      oemMatchStatus: null,
    });
    setMessage('Entretien enregistré dans le carnet local.');
    setTitle('');
    setScan(null);
  }

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.lead}>
        {activeVehicle.make} {activeVehicle.model} · {activeVehicle.year}
      </Text>

      <Button label="Scanner une facture (IA)" variant="secondary" onPress={runScan} disabled={scanning} />
      {scanning ? <ActivityIndicator color={colors.accent} /> : null}
      {scan ? (
        <Card>
          <Text style={styles.cardTitle}>Pré-remplissage simulé</Text>
          <Text style={styles.meta}>
            Confiance {Math.round(scan.confidence * 100)} % · {scan.vendorName}
          </Text>
          {scan.lines.map((line) => (
            <Text key={line.label} style={styles.meta}>
              {line.label}
            </Text>
          ))}
        </Card>
      ) : (
        <Text style={styles.help}>
          L’Edge Function Supabase n’est pas encore branchée. Le bouton lance une simulation propre, sans appel d’IA côté client.
        </Text>
      )}

      <Field label="Titre" value={title} onChangeText={setTitle} placeholder="Vidange + filtres" />
      <Field label="Date" value={performedOn} onChangeText={setPerformedOn} placeholder="AAAA-MM-JJ" autoCapitalize="none" />
      <Field label="Kilométrage" value={odometerKm} onChangeText={setOdometerKm} keyboardType="number-pad" />
      <Field label={`Montant (${currency})`} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="189.00" />
      <Field label="Notes" value={notes} onChangeText={setNotes} />

      <Text style={styles.section}>Échéance liée</Text>
      <View style={styles.wrap}>
        {vehicleSchedules.map((item) => (
          <Chip key={item.id} label={item.label} selected={scheduleId === item.id} onPress={() => setScheduleId(item.id)} />
        ))}
      </View>

      <Text style={styles.section}>Niveau de preuve</Text>
      <View style={styles.wrap}>
        {EVIDENCE.map((item) => (
          <Chip key={item.id} label={item.label} selected={evidence === item.id} onPress={() => setEvidence(item.id)} />
        ))}
      </View>

      {message ? <Text style={styles.message}>{message}</Text> : null}
      <Button label="Enregistrer l’entretien" onPress={submit} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  lead: { color: colors.ink, fontWeight: '700', fontSize: 16 },
  help: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  section: { color: colors.ink, fontWeight: '700', marginTop: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cardTitle: { color: colors.accent, fontWeight: '800' },
  meta: { color: colors.ink },
  message: { color: colors.accent, fontWeight: '600' },
});
