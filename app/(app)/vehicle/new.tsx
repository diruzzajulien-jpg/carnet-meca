import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Field } from '@/components/ui/Field';
import { CascadePicker } from '@/components/vehicle/CascadePicker';
import { vehicleCatalog, yearsForModel, type CatalogBrand, type CatalogModel, type CatalogPowertrain } from '@/constants/catalog';
import {
  MARKET_HINTS,
  MARKET_LABELS,
  SEVERITY_LABELS,
  SEVERITY_OPTIONS,
  USAGE_BY_MARKET,
  USAGE_LABELS,
  isUsageAllowed,
} from '@/constants/market';
import { colors } from '@/constants/theme';
import { useGarage } from '@/context/GarageContext';
import { useSettings } from '@/context/SettingsContext';
import type { Market, SeverityModifier, UsageCondition } from '@/types/carnet';
import { isIsoDate, todayIso } from '@/utils/dates';

const MARKETS: Market[] = ['FR_EU', 'QC_CA'];

type FieldErrors = Partial<Record<'make' | 'model' | 'year' | 'powertrain' | 'purchasedOn' | 'purchaseKm' | 'currentKm' | 'usage', string>>;

export default function NewVehicleScreen() {
  const router = useRouter();
  const { addVehicle } = useGarage();
  const { market: preferredMarket } = useSettings();

  const [market, setMarket] = useState<Market>(preferredMarket);
  const [brand, setBrand] = useState<CatalogBrand | null>(null);
  const [make, setMake] = useState('');
  const [model, setModel] = useState<CatalogModel | null>(null);
  const [modelName, setModelName] = useState('');
  const [year, setYear] = useState<number | null>(null);
  const [powertrain, setPowertrain] = useState<CatalogPowertrain | null>(null);
  const [powertrainLabel, setPowertrainLabel] = useState('');
  const [purchasedOn, setPurchasedOn] = useState('');
  const [purchaseKm, setPurchaseKm] = useState('');
  const [currentKm, setCurrentKm] = useState('');
  const [usage, setUsage] = useState<UsageCondition>('standard');
  const [severity, setSeverity] = useState<SeverityModifier[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});

  const yearOptions = useMemo(
    () => yearsForModel(model).map((item) => ({ id: String(item), label: String(item) })),
    [model],
  );

  function selectMarket(next: Market) {
    setMarket(next);
    if (!isUsageAllowed(next, usage)) setUsage('standard');
  }

  function submit() {
    const nextErrors: FieldErrors = {};
    const parsedPurchaseKm = Number(purchaseKm.replace(/\s/g, ''));
    const parsedCurrentKm = currentKm.trim() === '' ? parsedPurchaseKm : Number(currentKm.replace(/\s/g, ''));

    if (make.trim().length < 2) nextErrors.make = 'Choisis une marque, ou saisis-la librement.';
    if (modelName.trim().length < 1) nextErrors.model = 'Choisis un modèle, ou saisis-le librement.';
    if (year == null || year < 1985 || year > 2026) nextErrors.year = 'Année entre 1985 et 2026.';
    if (!powertrainLabel.trim()) nextErrors.powertrain = 'Indique la motorisation.';
    if (!isIsoDate(purchasedOn)) nextErrors.purchasedOn = 'Date au format AAAA-MM-JJ.';
    else if (purchasedOn > todayIso()) nextErrors.purchasedOn = 'La date d’achat est dans le futur.';
    if (!Number.isInteger(parsedPurchaseKm) || parsedPurchaseKm < 0) nextErrors.purchaseKm = 'Kilométrage entier, 0 ou plus.';
    if (!Number.isInteger(parsedCurrentKm) || parsedCurrentKm < parsedPurchaseKm) {
      nextErrors.currentKm = 'Doit être supérieur ou égal au km d’achat.';
    }
    if (!isUsageAllowed(market, usage)) nextErrors.usage = 'Condition incompatible avec ce marché.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    addVehicle({
      market,
      make: make.trim(),
      model: modelName.trim(),
      year: year as number,
      fuel: powertrain?.energy,
      energy: powertrain?.energy,
      gearbox: powertrain?.gearbox,
      powertrainLabel: powertrainLabel.trim(),
      purchasedOn,
      purchaseOdometerKm: parsedPurchaseKm,
      currentOdometerKm: parsedCurrentKm,
      usageCondition: usage,
      severityModifiers: severity,
    });
    router.replace('/vehicles');
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.help}>Marque, modèle, année, puis motorisation. « Autre / Saisie libre » reste disponible à chaque étape.</Text>

        <CascadePicker
          label="1. Marque"
          placeholder="Choisir une marque"
          valueLabel={make}
          error={errors.make}
          options={vehicleCatalog.brands.map((item) => ({ id: item.id, label: item.name }))}
          onSelect={(option) => {
            const next = vehicleCatalog.brands.find((item) => item.id === option.id) ?? null;
            setBrand(next);
            setMake(next?.name ?? option.label);
            setModel(null);
            setModelName('');
            setYear(null);
            setPowertrain(null);
            setPowertrainLabel('');
          }}
          onFreeText={(value) => {
            setBrand(null);
            setMake(value);
            setModel(null);
            setModelName('');
            setYear(null);
            setPowertrain(null);
            setPowertrainLabel('');
          }}
        />

        <CascadePicker
          label="2. Modèle"
          placeholder={make ? 'Choisir un modèle' : 'Choisis d’abord une marque'}
          valueLabel={modelName}
          disabled={!make}
          error={errors.model}
          options={(brand?.models ?? []).map((item) => ({
            id: item.id,
            label: item.name,
            hint: `${item.yearFrom} – ${item.yearTo}`,
          }))}
          onSelect={(option) => {
            const next = brand?.models.find((item) => item.id === option.id) ?? null;
            setModel(next);
            setModelName(next?.name ?? option.label);
            setYear(null);
            setPowertrain(null);
            setPowertrainLabel('');
          }}
          onFreeText={(value) => {
            setModel(null);
            setModelName(value);
            setYear(null);
            setPowertrain(null);
            setPowertrainLabel('');
          }}
        />

        <CascadePicker
          label="3. Année"
          placeholder={modelName ? 'Choisir une année' : 'Choisis d’abord un modèle'}
          valueLabel={year ? String(year) : ''}
          disabled={!modelName}
          error={errors.year}
          options={yearOptions}
          onSelect={(option) => {
            setYear(Number(option.id));
            setPowertrain(null);
            setPowertrainLabel('');
          }}
          onFreeText={(value) => {
            const parsed = Number(value);
            setYear(Number.isInteger(parsed) ? parsed : null);
            setPowertrain(null);
            setPowertrainLabel('');
          }}
        />

        <CascadePicker
          label="4. Motorisation / énergie / boîte"
          placeholder={year ? 'Choisir une motorisation' : 'Choisis d’abord une année'}
          valueLabel={powertrainLabel}
          disabled={!year}
          error={errors.powertrain}
          options={(model?.powertrains ?? []).map((item) => ({ id: item.id, label: item.label }))}
          onSelect={(option) => {
            const next = model?.powertrains.find((item) => item.id === option.id) ?? null;
            setPowertrain(next);
            setPowertrainLabel(next?.label ?? option.label);
          }}
          onFreeText={(value) => {
            setPowertrain(null);
            setPowertrainLabel(value);
          }}
        />

        <Text style={styles.section}>Marché</Text>
        <View style={styles.stack}>
          {MARKETS.map((item) => (
            <Chip key={item} label={`${MARKET_LABELS[item]} · ${MARKET_HINTS[item]}`} selected={item === market} onPress={() => selectMarket(item)} />
          ))}
        </View>

        <Text style={styles.section}>Achat et kilométrage</Text>
        <Field label="Date d’achat" value={purchasedOn} onChangeText={setPurchasedOn} error={errors.purchasedOn} placeholder="AAAA-MM-JJ" autoCapitalize="none" />
        <Field label="Kilométrage à l’achat" value={purchaseKm} onChangeText={setPurchaseKm} error={errors.purchaseKm} placeholder="84200" keyboardType="number-pad" />
        <Field
          label="Kilométrage actuel"
          value={currentKm}
          onChangeText={setCurrentKm}
          error={errors.currentKm}
          placeholder="Identique à l’achat si vide"
          keyboardType="number-pad"
        />

        <Text style={styles.section}>Usage</Text>
        {errors.usage ? <Text style={styles.error}>{errors.usage}</Text> : null}
        <View style={styles.wrap}>
          {USAGE_BY_MARKET[market].map((item) => (
            <Chip key={item} label={USAGE_LABELS[item]} selected={item === usage} onPress={() => setUsage(item)} />
          ))}
        </View>

        <Text style={styles.section}>Sévérité d’usage</Text>
        <Text style={styles.help}>Optionnel. Plusieurs choix possibles.</Text>
        <View style={styles.wrap}>
          {SEVERITY_OPTIONS.map((item) => (
            <Chip
              key={item}
              label={SEVERITY_LABELS[item]}
              selected={severity.includes(item)}
              onPress={() =>
                setSeverity((current) =>
                  current.includes(item) ? current.filter((value) => value !== item) : [...current, item],
                )
              }
            />
          ))}
        </View>

        <Button label="Enregistrer le véhicule" onPress={submit} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  help: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  section: { marginTop: 8, color: colors.ink, fontSize: 18, fontWeight: '700' },
  stack: { gap: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  error: { color: colors.danger, fontSize: 12 },
});
