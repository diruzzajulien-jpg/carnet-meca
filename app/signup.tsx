import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { colors } from '@/constants/theme';
import { useSession } from '@/context/SessionContext';

export default function SignupScreen() {
  const router = useRouter();
  const { signUp } = useSession();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.body}>
        <Text style={styles.copy}>Crée un compte local pour parcourir le carnet. Aucune donnée n’est envoyée.</Text>
        <Field label="Nom" value={displayName} onChangeText={setDisplayName} />
        <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <Field label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button
          label="Créer un compte"
          onPress={() => {
            const message = signUp(displayName, email, password);
            if (message) {
              setError(message);
              return;
            }
            router.replace('/vehicles');
          }}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 12 },
  copy: { color: colors.muted, lineHeight: 20 },
  error: { color: colors.danger },
});
