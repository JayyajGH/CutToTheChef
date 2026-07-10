import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Image, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IngredientList } from '@/components/ingredient-list';
import { StepList } from '@/components/step-list';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useRecipe } from '@/hooks/use-recipe';

export default function RecipeScreen() {
  const { url } = useLocalSearchParams<{ url?: string }>();
  const { recipe, loading, error } = useRecipe(url);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ThemedText type="linkPrimary">{'‹ New recipe'}</ThemedText>
        </TouchableOpacity>

        {loading && (
          <ThemedView style={styles.centered}>
            <ActivityIndicator size="large" />
            <ThemedText themeColor="textSecondary">Fetching recipe…</ThemedText>
          </ThemedView>
        )}

        {!loading && error && (
          <ThemedView style={styles.centered}>
            <ThemedText style={styles.errorText}>{error}</ThemedText>
          </ThemedView>
        )}

        {!loading && !error && recipe && (
          <ScrollView contentContainerStyle={styles.content}>
            {recipe.image && <Image source={{ uri: recipe.image }} style={styles.image} />}
            <ThemedText type="title" style={styles.title}>
              {recipe.title}
            </ThemedText>
            <IngredientList ingredients={recipe.ingredients} />
            <StepList steps={recipe.steps} />
          </ScrollView>
        )}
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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  content: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.four,
  },
  image: {
    width: '100%',
    height: 220,
    borderRadius: Spacing.three,
  },
  title: {
    fontSize: 32,
    lineHeight: 38,
  },
  errorText: {
    textAlign: 'center',
    color: '#d0342c',
  },
});
