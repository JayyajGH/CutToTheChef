import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { UrlInput } from '@/components/url-input';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { supabase } from '@/lib/supabase';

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
  const theme = useTheme();

  async function saveSearch(url: string) {
    if (!user) {
      console.log("No logged in user")
      return
    }

    const { data, error } = await supabase
      .from('search_history')
      .upsert({
        user_id: user.id,
        url: url,
      }, {
        onConflict: 'user_id,url'
      })

    if (error) {
      console.error("Failed to save search:", error.message)
      return
    }

    console.log("Saved:", data)
  }

  const handleSubmit = () => {
    const trimmed = url.trim();
    if (!isHttpUrl(trimmed)) {
      setError('Enter a valid recipe URL, starting with http:// or https://.');
      return;
    }
    setError(null);

    saveSearch(trimmed);
  
    router.push({ pathname: '/recipe', params: { url: trimmed } });
  };

  if (user) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ThemedView style={styles.accountRow}>
            <ThemedText themeColor="textSecondary" type="small">
              {user.email}
            </ThemedText>
            <TouchableOpacity onPress={() => signOut()}>
              <ThemedText type="linkPrimary">Sign out</ThemedText>
            </TouchableOpacity>
          </ThemedView>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}>
            <ThemedText type="title" style={styles.title}>
              Cut to the Chef
            </ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.subtitle}>
              Paste a recipe link and skip straight to the ingredients and steps.
            </ThemedText>
            <UrlInput value={url} onChangeText={setUrl} onSubmit={handleSubmit} />
            {error && <ThemedText style={styles.error}>{error}</ThemedText>}

            <ThemedView style={styles.historySection}>
              <ThemedText type="smallBold" themeColor="textSecondary" style={styles.historyTitle}>
                Previously Searched Recipes
              </ThemedText>
              <ThemedView
                style={[
                  styles.historyPlaceholderCard,
                  { backgroundColor: theme.backgroundElement },
                ]}>
                <ThemedText themeColor="textSecondary" style={styles.historyPlaceholderText}>
                  Your previously searched recipes will appear here.
                </ThemedText>
              </ThemedView>
            </ThemedView>
          </ScrollView>
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeAreaCenter}>
        <ThemedView style={styles.accountRow}>
          <TouchableOpacity onPress={() => router.push('/login')}>
            <ThemedText type="linkPrimary">Sign in</ThemedText>
          </TouchableOpacity>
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
    alignSelf: 'center',
    maxWidth: MaxContentWidth,
    width: '100%',
  },
  safeAreaCenter: {
    flex: 1,
    justifyContent: 'center',
    alignSelf: 'center',
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
  },
  scrollContent: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.six,
    paddingBottom: Spacing.four,
    gap: Spacing.three,
  },
  accountRow: {
    position: 'absolute',
    top: Spacing.three,
    right: Spacing.four,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    zIndex: 10,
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
  historySection: {
    marginTop: Spacing.four,
    gap: Spacing.two,
  },
  historyTitle: {
    fontSize: 16,
  },
  historyPlaceholderCard: {
    borderRadius: Spacing.two,
    padding: Spacing.four,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(150, 150, 150, 0.25)',
    borderStyle: 'dashed',
    minHeight: 120,
  },
  historyPlaceholderText: {
    textAlign: 'center',
  },
});

