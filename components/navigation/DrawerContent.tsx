import { usePathname, useRouter } from 'expo-router';
import { DrawerContentScrollView, type DrawerContentComponentProps } from 'expo-router/drawer';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { useGarage } from '@/context/GarageContext';
import { useSession } from '@/context/SessionContext';

const ITEMS: { href: '/vehicles' | '/maintenance/new' | '/maintenance/done' | '/maintenance/upcoming' | '/score' | '/report'; label: string }[] = [
  { href: '/vehicles', label: 'Mes véhicules' },
  { href: '/maintenance/new', label: 'Ajouter un entretien' },
  { href: '/maintenance/done', label: 'Mes entretiens effectués' },
  { href: '/maintenance/upcoming', label: 'Mes entretiens à venir' },
  { href: '/score', label: 'Mon évaluation note carnet méca' },
  { href: '/report', label: 'Générer un rapport' },
];

export function DrawerContent(props: DrawerContentComponentProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { vehicles, activeVehicle, setActiveVehicleId } = useGarage();
  const { user } = useSession();

  return (
    <DrawerContentScrollView {...props} contentContainerStyle={styles.scroll}>
      <View style={styles.brand}>
        <Text style={styles.kicker}>Carnet Méca</Text>
        <Text style={styles.user}>{user?.displayName ?? ''}</Text>
      </View>

      {vehicles.length > 1 ? (
        <View style={styles.selector}>
          <Text style={styles.selectorLabel}>Véhicule actif</Text>
          {vehicles.map((vehicle) => {
            const selected = vehicle.id === activeVehicle?.id;
            return (
              <Pressable
                key={vehicle.id}
                onPress={() => setActiveVehicleId(vehicle.id)}
                style={[styles.vehicle, selected && styles.vehicleOn]}
              >
                <Text style={[styles.vehicleTitle, selected && styles.vehicleTitleOn]}>
                  {vehicle.make} {vehicle.model}
                </Text>
                <Text style={styles.vehicleMeta}>
                  {vehicle.year} · {vehicle.currentOdometerKm.toLocaleString('fr-FR')} km
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : activeVehicle ? (
        <View style={styles.selector}>
          <Text style={styles.selectorLabel}>Véhicule actif</Text>
          <Text style={styles.singleVehicle}>
            {activeVehicle.make} {activeVehicle.model} · {activeVehicle.year}
          </Text>
        </View>
      ) : (
        <View style={styles.selector}>
          <Text style={styles.selectorLabel}>Aucun véhicule</Text>
        </View>
      )}

      {ITEMS.map((item) => {
        const selected = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Pressable
            key={item.href}
            onPress={() => {
              props.navigation.closeDrawer();
              router.push(item.href);
            }}
            style={[styles.item, selected && styles.itemOn]}
          >
            <Text style={[styles.itemLabel, selected && styles.itemLabelOn]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 32 },
  brand: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, gap: 4 },
  kicker: { color: colors.accent, fontWeight: '800', letterSpacing: 0.4 },
  user: { color: colors.muted, fontSize: 13 },
  selector: {
    marginHorizontal: 12,
    marginBottom: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 8,
  },
  selectorLabel: { color: colors.muted, fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  vehicle: { padding: 8, borderRadius: 10 },
  vehicleOn: { backgroundColor: colors.accentSoft },
  vehicleTitle: { color: colors.ink, fontWeight: '700' },
  vehicleTitleOn: { color: colors.accent },
  vehicleMeta: { color: colors.muted, fontSize: 12 },
  singleVehicle: { color: colors.ink, fontWeight: '700' },
  item: { marginHorizontal: 12, marginBottom: 4, paddingVertical: 12, paddingHorizontal: 12, borderRadius: 12 },
  itemOn: { backgroundColor: colors.ink },
  itemLabel: { color: colors.ink, fontSize: 15, fontWeight: '600' },
  itemLabelOn: { color: colors.headerText },
});
