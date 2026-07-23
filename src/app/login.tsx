import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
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
  const { sendMagicLink, completeSessionFromUrl } = useAuth();

  const [step, setStep] = useState<'email' | 'sent'>('email');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handledUrl = useRef<string | null>(null);

  const incomingUrl = Linking.useLinkingURL();

  useEffect(() => {
    if (!incomingUrl || incomingUrl === handledUrl.current) {
      return;
    }
    if (!incomingUrl.includes('access_token') && !incomingUrl.includes('error')) {
      return;
    }
    handledUrl.current = incomingUrl;
    setCompleting(true);
    completeSessionFromUrl(incomingUrl).then(({ error: completeError }) => {
      setCompleting(false);
      if (completeError) {
        setError(completeError);
        return;
      }
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/');
      }
    });
  }, [incomingUrl, completeSessionFromUrl]);

  const handleSendLink = async () => {
    const trimmed = email.trim();
    if (!isValidEmail(trimmed)) {
      setError('Enter a valid email address.');
      return;
    }
    setError(null);
    setLoading(true);
    const { error: sendError } = await sendMagicLink(trimmed);
    setLoading(false);
    if (sendError) {
      setError(sendError);
      return;
    }
    setStep('sent');
  };

  const handleUseDifferentEmail = () => {
    setStep('email');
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
                Enter your email and we&apos;ll send you a magic link to sign in.
              </ThemedText>
              <TextInput
                value={email}
                onChangeText={setEmail}
                onSubmitEditing={handleSendLink}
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
                onPress={handleSendLink}
                disabled={loading}
                style={[styles.button, loading && styles.buttonDisabled]}>
                <ThemedText type="smallBold" style={styles.buttonText}>
                  {loading ? 'Sending…' : 'Send magic link'}
                </ThemedText>
              </TouchableOpacity>
            </>
          )}

          {step === 'sent' && (
            <>
              <ThemedText themeColor="textSecondary" style={styles.subtitle}>
                {completing
                  ? 'Signing you in…'
                  : `We sent a sign-in link to ${email.trim()}. Open it on this device to finish signing in.`}
              </ThemedText>
              {completing && <ActivityIndicator color={theme.text} />}
              <TouchableOpacity onPress={handleUseDifferentEmail} disabled={loading || completing}>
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
