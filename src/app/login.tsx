import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export default function LoginScreen() {
  const theme = useTheme();
  const { sendOtp, verifyOtp } = useAuth();

  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSendCode = async () => {
    const trimmed = email.trim();
    if (!isValidEmail(trimmed)) {
      setError('Enter a valid email address.');
      return;
    }
    setError(null);
    setLoading(true);
    const { error: sendError } = await sendOtp(trimmed);
    setLoading(false);
    if (sendError) {
      setError(sendError);
      return;
    }
    setStep('code');
  };

  const handleVerifyCode = async () => {
    const trimmed = code.trim();
    if (trimmed.length === 0) {
      setError('Enter the code from your email.');
      return;
    }
    setError(null);
    setLoading(true);
    const { error: verifyError } = await verifyOtp(email.trim(), trimmed);
    setLoading(false);
    if (verifyError) {
      setError(verifyError);
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const handleUseDifferentEmail = () => {
    setStep('email');
    setCode('');
    setError(null);
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ThemedText type="linkPrimary">{'‹ Back'}</ThemedText>
        </TouchableOpacity>

        <ThemedView style={styles.content}>
          <ThemedText type="title" style={styles.title}>
            Sign in
          </ThemedText>

          {step === 'email' && (
            <>
              <ThemedText themeColor="textSecondary" style={styles.subtitle}>
                Enter your email and we&apos;ll send you a one-time sign-in code.
              </ThemedText>
              <TextInput
                value={email}
                onChangeText={setEmail}
                onSubmitEditing={handleSendCode}
                placeholder="you@example.com"
                placeholderTextColor={theme.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                returnKeyType="go"
                editable={!loading}
                style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
              />
              <TouchableOpacity
                onPress={handleSendCode}
                disabled={loading}
                style={[styles.button, loading && styles.buttonDisabled]}>
                <ThemedText type="smallBold" style={styles.buttonText}>
                  {loading ? 'Sending…' : 'Send code'}
                </ThemedText>
              </TouchableOpacity>
            </>
          )}

          {step === 'code' && (
            <>
              <ThemedText themeColor="textSecondary" style={styles.subtitle}>
                Enter the 6-digit code we sent to {email.trim()}.
              </ThemedText>
              <TextInput
                value={code}
                onChangeText={setCode}
                onSubmitEditing={handleVerifyCode}
                placeholder="123456"
                placeholderTextColor={theme.textSecondary}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                returnKeyType="go"
                editable={!loading}
                style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
              />
              <TouchableOpacity
                onPress={handleVerifyCode}
                disabled={loading}
                style={[styles.button, loading && styles.buttonDisabled]}>
                <ThemedText type="smallBold" style={styles.buttonText}>
                  {loading ? 'Verifying…' : 'Verify code'}
                </ThemedText>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleUseDifferentEmail} disabled={loading}>
                <ThemedText type="linkPrimary">Use a different email</ThemedText>
              </TouchableOpacity>
            </>
          )}

          {error && <ThemedText style={styles.error}>{error}</ThemedText>}
        </ThemedView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    alignSelf: 'center',
    maxWidth: MaxContentWidth,
    width: '100%',
  },
  backButton: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
  },
  input: {
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    fontSize: 16,
  },
  button: {
    backgroundColor: '#3c87f7',
    borderRadius: Spacing.two,
    paddingVertical: Spacing.three,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#ffffff',
  },
  error: {
    color: '#d0342c',
    textAlign: 'center',
  },
});
