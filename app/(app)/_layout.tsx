import { Redirect } from 'expo-router';
import { Drawer } from 'expo-router/drawer';

import { AppHeader } from '@/components/navigation/AppHeader';
import { DrawerContent } from '@/components/navigation/DrawerContent';
import { colors } from '@/constants/theme';
import { useSession } from '@/context/SessionContext';

export default function AppDrawerLayout() {
  const { user } = useSession();
  if (!user) return <Redirect href="/" />;

  return (
    <Drawer
      drawerContent={(props) => <DrawerContent {...props} />}
      screenOptions={{
        header: ({ options }) => <AppHeader title={String(options.title ?? 'Carnet Méca')} />,
        drawerStyle: { backgroundColor: colors.bg, width: 312 },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Drawer.Screen name="vehicles" options={{ title: 'Mes véhicules', drawerLabel: 'Mes véhicules' }} />
      <Drawer.Screen name="maintenance/new" options={{ title: 'Ajouter un entretien', drawerLabel: 'Ajouter un entretien' }} />
      <Drawer.Screen
        name="maintenance/done"
        options={{ title: 'Mes entretiens effectués', drawerLabel: 'Mes entretiens effectués' }}
      />
      <Drawer.Screen
        name="maintenance/upcoming"
        options={{ title: 'Mes entretiens à venir', drawerLabel: 'Mes entretiens à venir' }}
      />
      <Drawer.Screen
        name="score"
        options={{ title: 'Mon évaluation note carnet méca', drawerLabel: 'Mon évaluation note carnet méca' }}
      />
      <Drawer.Screen name="report" options={{ title: 'Générer un rapport', drawerLabel: 'Générer un rapport' }} />
      <Drawer.Screen name="settings" options={{ title: 'Paramètres', drawerItemStyle: { display: 'none' } }} />
      <Drawer.Screen
        name="vehicle/new"
        options={{ title: 'Ajouter un véhicule', drawerItemStyle: { display: 'none' } }}
      />
    </Drawer>
  );
}
