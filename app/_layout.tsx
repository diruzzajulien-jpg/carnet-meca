import 'react-native-gesture-handler';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { GarageProvider } from '@/context/GarageContext';
import { SessionProvider } from '@/context/SessionContext';
import { SettingsProvider } from '@/context/SettingsContext';
import { colors } from '@/constants/theme';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SessionProvider>
        <SettingsProvider>
          <GarageProvider>
            <StatusBar style="light" />
            <Stack
              screenOptions={{
                headerStyle: { backgroundColor: colors.header },
                headerTintColor: colors.headerText,
                headerTitleStyle: { fontWeight: '600' },
                headerShadowVisible: false,
                contentStyle: { backgroundColor: colors.bg },
              }}
            >
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="login" options={{ title: 'Connexion' }} />
              <Stack.Screen name="signup" options={{ title: 'Créer un compte' }} />
              <Stack.Screen name="(app)" options={{ headerShown: false }} />
            </Stack>
          </GarageProvider>
        </SettingsProvider>
      </SessionProvider>
    </GestureHandlerRootView>
  );
}
