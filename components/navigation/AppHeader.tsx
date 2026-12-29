import { useNavigation, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/theme';

export function AppHeader({ title }: { title: string }) {
  const navigation = useNavigation();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingTop: insets.top + 8 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ouvrir le menu"
        onPress={() => {
          if ('openDrawer' in navigation && typeof navigation.openDrawer === 'function') {
            navigation.openDrawer();
          }
        }}
        style={styles.side}
      >
        <Text style={styles.icon}>☰</Text>
      </Pressable>
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Paramètres"
        onPress={() => router.push('/settings')}
        style={styles.side}
      >
        <Text style={styles.icon}>⚙</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.header,
    paddingHorizontal: 8,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  side: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { color: colors.headerText, fontSize: 22 },
  title: {
    flex: 1,
    textAlign: 'center',
    color: colors.headerText,
    fontSize: 16,
    fontWeight: '700',
  },
});
