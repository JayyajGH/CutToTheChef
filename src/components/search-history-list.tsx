import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, TouchableOpacity } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { HistoryItem } from '@/hooks/use-search-history';

interface SearchHistoryListProps {
  items: HistoryItem[];
  loading: boolean;
  error: string | null;
  onSelectUrl?: (url: string) => void;
}

function formatUrlDisplay(urlStr: string): { host: string; displayPath: string } {
  try {
    const parsed = new URL(urlStr);
    const host = parsed.hostname.replace(/^www\./, '');
    let path = decodeURIComponent(parsed.pathname).replace(/\/$/, '');
    if (!path) {
      path = urlStr;
    } else {
      // Get the last segment or readable title from path
      const segments = path.split('/').filter(Boolean);
      const lastSegment = segments[segments.length - 1];
      if (lastSegment) {
        path = lastSegment
          .replace(/[-_]/g, ' ')
          .replace(/\.\w+$/, '')
          .replace(/\b\w/g, (c) => c.toUpperCase());
      }
    }
    return { host, displayPath: path };
  } catch {
    return { host: '', displayPath: urlStr };
  }
}

export function SearchHistoryList({
  items,
  loading,
  error,
  onSelectUrl,
}: SearchHistoryListProps) {
  const theme = useTheme();

  if (loading && items.length === 0) {
    return (
      <ThemedView
        style={[
          styles.containerCard,
          { backgroundColor: theme.backgroundElement },
        ]}>
        <ActivityIndicator size="small" color={theme.textSecondary} />
        <ThemedText themeColor="textSecondary" style={styles.centerText}>
          Loading search history…
        </ThemedText>
      </ThemedView>
    );
  }

  if (error) {
    return (
      <ThemedView
        style={[
          styles.containerCard,
          { backgroundColor: theme.backgroundElement },
        ]}>
        <ThemedText style={styles.errorText}>
          Failed to load history: {error}
        </ThemedText>
      </ThemedView>
    );
  }

  if (items.length === 0) {
    return (
      <ThemedView
        style={[
          styles.placeholderCard,
          { backgroundColor: theme.backgroundElement },
        ]}>
        <ThemedText themeColor="textSecondary" style={styles.centerText}>
          Your previously searched recipes will appear here.
        </ThemedText>
      </ThemedView>
    );
  }

  const handlePress = (url: string) => {
    if (onSelectUrl) {
      onSelectUrl(url);
    } else {
      router.push({ pathname: '/recipe', params: { url } });
    }
  };

  return (
    <ThemedView style={styles.listContainer}>
      {items.map((item, index) => {
        const { host, displayPath } = formatUrlDisplay(item.url);
        return (
          <TouchableOpacity
            key={item.id ? String(item.id) : `${item.url}-${index}`}
            onPress={() => handlePress(item.url)}
            activeOpacity={0.7}
            style={[
              styles.itemCard,
              { backgroundColor: theme.backgroundElement },
            ]}>
            <ThemedView style={styles.itemHeader}>
              {host ? (
                <ThemedText type="smallBold" themeColor="textSecondary" style={styles.hostBadge}>
                  {host}
                </ThemedText>
              ) : null}
              <ThemedText type="small" themeColor="textSecondary">
                ›
              </ThemedText>
            </ThemedView>
            <ThemedText type="default" style={styles.itemTitle} numberOfLines={2}>
              {displayPath}
            </ThemedText>
            <ThemedText type="code" themeColor="textSecondary" style={styles.urlText} numberOfLines={1}>
              {item.url}
            </ThemedText>
          </TouchableOpacity>
        );
      })}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  listContainer: {
    gap: Spacing.two,
  },
  containerCard: {
    borderRadius: Spacing.two,
    padding: Spacing.four,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    minHeight: 100,
  },
  placeholderCard: {
    borderRadius: Spacing.two,
    padding: Spacing.four,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(150, 150, 150, 0.25)',
    borderStyle: 'dashed',
    minHeight: 100,
  },
  centerText: {
    textAlign: 'center',
  },
  errorText: {
    color: '#d0342c',
    textAlign: 'center',
  },
  itemCard: {
    borderRadius: Spacing.two,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  hostBadge: {
    fontSize: 12,
    textTransform: 'lowercase',
  },
  itemTitle: {
    fontWeight: '600',
  },
  urlText: {
    fontSize: 11,
    opacity: 0.8,
  },
});
