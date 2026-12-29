import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { colors } from '@/constants/theme';

export function EmptyVehicle({ message }: { message: string }) {
  const router = useRouter();
  return (
    <View style={styles.box}>
      <Text style={styles.text}>{message}</Text>
      <Button label="Ajouter un véhicule" onPress={() => router.push('/vehicle/new')} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 12, padding: 20 },
  text: { color: colors.muted, fontSize: 15, lineHeight: 22 },
});
