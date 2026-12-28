import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  MARKET_HINTS,
  MARKET_LABELS,
  SEVERITY_LABELS,
  SEVERITY_OPTIONS,
  USAGE_BY_MARKET,
  USAGE_LABELS,
  isUsageAllowed,
} from '@/constants/market';
import type { Market, NewVehicleInput, SeverityModifier, UsageCondition } from '@/types/carnet';

const MARKETS: Market[] = ['FR_EU', 'QC_CA'];

type FieldErrors = Partial<Record<'make' | 'model' | 'year' | 'purchasedOn' | 'purchaseKm' | 'currentKm' | 'usage', string>>;

export default function NewVehicleScreen() {
  const [market, setMarket] = useState<Market>('FR_EU');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [vin, setVin] = useState('');
  const [purchasedOn, setPurchasedOn] = useState('');
  const [purchaseKm, setPurchaseKm] = useState('');
  const [currentKm, setCurrentKm] = useState('');
  const [usage, setUsage] = useState<UsageCondition>('standard');
  const [severity, setSeverity] = useState<SeverityModifier[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [draft, setDraft] = useState<NewVehicleInput | null>(null);

  function resetDraft() {
    setDraft(null);
  }

  function selectMarket(next: Market) {
    setMarket(next);
    resetDraft();
    if (!isUsageAllowed(next, usage)) setUsage('standard');
  }

  function toggleSeverity(modifier: SeverityModifier) {
    setDraft(null);
    setSeverity((current) =>
      current.includes(modifier) ? current.filter((item) => item !== modifier) : [...current, modifier],
    );
  }

  function submit() {
    const nextErrors: FieldErrors = {};
    const trimmedMake = make.trim();
    const trimmedModel = model.trim();
    const parsedYear = Number(year);
    const parsedPurchaseKm = Number(purchaseKm.replace(/\s/g, ''));
    const parsedCurrentKm = currentKm.trim() === '' ? parsedPurchaseKm : Number(currentKm.replace(/\s/g, ''));

    if (trimmedMake.length < 2) nextErrors.make = 'Indique la marque.';
    if (trimmedModel.length < 1) nextErrors.model = 'Indique le modèle.';
    if (!Number.isInteger(parsedYear) || parsedYear < 1950 || parsedYear > new Date().getFullYear() + 1) {
      nextErrors.year = 'Année invalide.';
    }
    if (!isIsoDate(purchasedOn)) nextErrors.purchasedOn = 'Date au format AAAA-MM-JJ.';
    else if (purchasedOn > todayIso()) nextErrors.purchasedOn = 'La date d’achat est dans le futur.';
    if (!Number.isInteger(parsedPurchaseKm) || parsedPurchaseKm < 0) nextErrors.purchaseKm = 'Kilométrage entier, 0 ou plus.';
    if (!Number.isInteger(parsedCurrentKm) || parsedCurrentKm < parsedPurchaseKm) {
      nextErrors.currentKm = 'Doit être supérieur ou égal au km d’achat.';
    }
    if (!isUsageAllowed(market, usage)) nextErrors.usage = 'Condition incompatible avec ce marché.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setDraft(null);
      return;
    }

    const vinValue = vin.trim().toUpperCase();
    setDraft({
      market,
      make: trimmedMake,
      model: trimmedModel,
      year: parsedYear,
      ...(vinValue ? { vin: vinValue } : {}),
      purchasedOn,
      purchaseOdometerKm: parsedPurchaseKm,
      currentOdometerKm: parsedCurrentKm,
      usageCondition: usage,
      severityModifiers: severity,
    });
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.section}>Marché</Text>
          <View style={styles.row}>
            {MARKETS.map((item) => {
              const selected = item === market;
              return (
                <Pressable
                  key={item}
                  onPress={() => selectMarket(item)}
                  style={[styles.choice, selected && styles.choiceOn]}
                >
                  <Text style={[styles.choiceTitle, selected && styles.choiceTitleOn]}>{MARKET_LABELS[item]}</Text>
                  <Text style={[styles.choiceHint, selected && styles.choiceHintOn]}>{MARKET_HINTS[item]}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.section}>Véhicule</Text>
          <Field label="Marque" value={make} onChangeText={(value) => { resetDraft(); setMake(value); }} error={errors.make} placeholder="Peugeot" />
          <Field label="Modèle" value={model} onChangeText={(value) => { resetDraft(); setModel(value); }} error={errors.model} placeholder="308" />
          <Field
            label="Année"
            value={year}
            onChangeText={(value) => { resetDraft(); setYear(value); }}
            error={errors.year}
            placeholder="2018"
            keyboardType="number-pad"
          />
          <Field
            label="VIN (optionnel)"
            value={vin}
            onChangeText={(value) => { resetDraft(); setVin(value); }}
            autoCapitalize="characters"
            placeholder="VF3..."
          />

          <Text style={styles.section}>Achat</Text>
          <Field
            label="Date d’achat"
            value={purchasedOn}
            onChangeText={(value) => { resetDraft(); setPurchasedOn(value); }}
            error={errors.purchasedOn}
            placeholder="AAAA-MM-JJ"
            autoCapitalize="none"
          />
          <Field
            label="Kilométrage à l’achat"
            value={purchaseKm}
            onChangeText={(value) => { resetDraft(); setPurchaseKm(value); }}
            error={errors.purchaseKm}
            placeholder="84200"
            keyboardType="number-pad"
          />
          <Field
            label="Kilométrage actuel"
            value={currentKm}
            onChangeText={(value) => { resetDraft(); setCurrentKm(value); }}
            error={errors.currentKm}
            placeholder="Identique à l’achat si vide"
            keyboardType="number-pad"
          />

          <Text style={styles.section}>Usage</Text>
          {errors.usage ? <Text style={styles.error}>{errors.usage}</Text> : null}
          <View style={styles.wrap}>
            {USAGE_BY_MARKET[market].map((item) => {
              const selected = item === usage;
              return (
                <Pressable key={item} onPress={() => { resetDraft(); setUsage(item); }} style={[styles.chip, selected && styles.chipOn]}>
                  <Text style={[styles.chipLabel, selected && styles.chipLabelOn]}>{USAGE_LABELS[item]}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.section}>Sévérité d’usage</Text>
          <Text style={styles.help}>Optionnel. Plusieurs choix possibles. Raccourcit les échéances dans le score.</Text>
          <View style={styles.wrap}>
            {SEVERITY_OPTIONS.map((item) => {
              const selected = severity.includes(item);
              return (
                <Pressable key={item} onPress={() => toggleSeverity(item)} style={[styles.chip, selected && styles.chipOn]}>
                  <Text style={[styles.chipLabel, selected && styles.chipLabelOn]}>{SEVERITY_LABELS[item]}</Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable style={styles.submit} onPress={submit}>
            <Text style={styles.submitLabel}>Créer le véhicule</Text>
          </Pressable>

          {draft ? <DraftCard draft={draft} /> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({
  label,
  error,
  ...input
}: {
  label: string;
  error?: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'number-pad';
  autoCapitalize?: 'none' | 'characters' | 'sentences';
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...input}
        placeholderTextColor="#8A8175"
        style={[styles.input, error ? styles.inputError : null]}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

function DraftCard({ draft }: { draft: NewVehicleInput }) {
  const severity = draft.severityModifiers.map((item) => SEVERITY_LABELS[item]).join(', ') || 'Aucune';
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Véhicule prêt à enregistrer</Text>
      <Text style={styles.cardLine}>
        {draft.make} {draft.model} · {draft.year}
      </Text>
      <Text style={styles.cardLine}>{MARKET_LABELS[draft.market]}</Text>
      <Text style={styles.cardLine}>
        Achat le {draft.purchasedOn} à {draft.purchaseOdometerKm.toLocaleString('fr-FR')} km
      </Text>
      <Text style={styles.cardLine}>
        Actuel {draft.currentOdometerKm.toLocaleString('fr-FR')} km · {USAGE_LABELS[draft.usageCondition]}
      </Text>
      <Text style={styles.cardLine}>Sévérité : {severity}</Text>
    </View>
  );
}

function isIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F1EA' },
  flex: { flex: 1 },
  content: { padding: 20, gap: 10, paddingBottom: 40 },
  section: {
    marginTop: 12,
    color: '#1C1915',
    fontSize: 18,
    fontWeight: '700',
  },
  help: { color: '#5C564C', fontSize: 13, lineHeight: 18 },
  row: { gap: 10 },
  choice: {
    borderWidth: 1,
    borderColor: '#D9D1C4',
    backgroundColor: '#FFFDF9',
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  choiceOn: { borderColor: '#0F6E56', backgroundColor: '#E7F4EF' },
  choiceTitle: { color: '#1C1915', fontSize: 16, fontWeight: '700' },
  choiceTitleOn: { color: '#0F6E56' },
  choiceHint: { color: '#5C564C', fontSize: 13 },
  choiceHintOn: { color: '#1C1915' },
  field: { gap: 6 },
  label: { color: '#3F3A33', fontSize: 13, fontWeight: '600' },
  input: {
    backgroundColor: '#FFFDF9',
    borderWidth: 1,
    borderColor: '#D9D1C4',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1C1915',
  },
  inputError: { borderColor: '#9B2C2C' },
  error: { color: '#9B2C2C', fontSize: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D9D1C4',
    backgroundColor: '#FFFDF9',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipOn: { backgroundColor: '#1C1915', borderColor: '#1C1915' },
  chipLabel: { color: '#1C1915', fontSize: 14, fontWeight: '600' },
  chipLabelOn: { color: '#F4F1EA' },
  submit: {
    marginTop: 16,
    backgroundColor: '#0F6E56',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  submitLabel: { color: '#F4F1EA', fontSize: 16, fontWeight: '700' },
  card: {
    marginTop: 8,
    backgroundColor: '#FFFDF9',
    borderRadius: 14,
    padding: 16,
    gap: 4,
    borderWidth: 1,
    borderColor: '#D9D1C4',
  },
  cardTitle: { color: '#0F6E56', fontWeight: '700', marginBottom: 4 },
  cardLine: { color: '#1C1915', fontSize: 14, lineHeight: 20 },
});
