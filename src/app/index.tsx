import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { UrlInput } from '@/components/url-input';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function HomeScreen() {
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { user, signOut } = useAuth();

  const handleSubmit = () => {
    const trimmed = url.trim();
    if (!isHttpUrl(trimmed)) {
      setError('Enter a valid recipe URL, starting with http:// or https://.');
      return;
    }
    setError(null);
    router.push({ pathname: '/recipe', params: { url: trimmed } });
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedView style={styles.accountRow}>
          {user ? (
            <>
              <ThemedText themeColor="textSecondary" type="small">
                {user.email}
              </ThemedText>
              <TouchableOpacity onPress={() => signOut()}>
                <ThemedText type="linkPrimary">Sign out</ThemedText>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity onPress={() => router.push('/login')}>
              <ThemedText type="linkPrimary">Sign in</ThemedText>
            </TouchableOpacity>
          )}
        </ThemedView>
        <ThemedText type="title" style={styles.title}>
          Cut to the Chef
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.subtitle}>
          Paste a recipe link and skip straight to the ingredients and steps.
        </ThemedText>
        <UrlInput value={url} onChangeText={setUrl} onSubmit={handleSubmit} />
        {error && <ThemedText style={styles.error}>{error}</ThemedText>}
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
    justifyContent: 'center',
    alignSelf: 'center',
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
  },
  accountRow: {
    position: 'absolute',
    top: Spacing.three,
    right: Spacing.four,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
  },
  error: {
    color: '#d0342c',
    textAlign: 'center',
  },
});
