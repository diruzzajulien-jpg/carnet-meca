import 'react-native-gesture-handler';

import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#1C1915' },
        headerTintColor: '#F4F1EA',
        headerTitleStyle: { fontWeight: '600' },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: '#F4F1EA' },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Carnet Méca' }} />
      <Stack.Screen name="vehicle/new" options={{ title: 'Nouveau véhicule' }} />
    </Stack>
  );
}
