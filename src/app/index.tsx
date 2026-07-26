import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SearchHistoryList } from '@/components/search-history-list';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { UrlInput } from '@/components/url-input';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useSearchHistory } from '@/hooks/use-search-history';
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
  const { history, loading: historyLoading, error: historyError, refetch: refetchHistory } = useSearchHistory(user?.id);

  useFocusEffect(
    useCallback(() => {
      if (user?.id) {
        refetchHistory();
      }
    }, [user?.id, refetchHistory])
  );

  async function saveSearch(searchUrl: string) {
    if (!user) {
      console.log('No logged in user');
      return;
    }

    const { data, error: saveError } = await supabase
      .from('search_history')
      .upsert(
        {
          user_id: user.id,
          url: searchUrl,
        },
        {
          onConflict: 'user_id,url',
        }
      );

    if (saveError) {
      console.error('Failed to save search:', saveError.message);
      return;
    }

    console.log('Saved search:', data);
  }

  const handleSubmit = async () => {
    const trimmed = url.trim();
    if (!isHttpUrl(trimmed)) {
      setError('Enter a valid recipe URL, starting with http:// or https://.');
      return;
    }
    setError(null);

    await saveSearch(trimmed);
    refetchHistory();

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
              <SearchHistoryList
                items={history}
                loading={historyLoading}
                error={historyError}
              />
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
});


