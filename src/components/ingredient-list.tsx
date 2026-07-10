import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

interface IngredientListProps {
  ingredients: string[];
}

export function IngredientList({ ingredients }: IngredientListProps) {
  return (
    <ThemedView style={styles.container}>
      <ThemedText type="subtitle">Ingredients</ThemedText>
      {ingredients.map((ingredient, index) => (
        <ThemedView key={index} style={styles.row}>
          <ThemedText themeColor="textSecondary">{'•'}</ThemedText>
          <ThemedText style={styles.text}>{ingredient}</ThemedText>
        </ThemedView>
      ))}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  text: {
    flex: 1,
  },
});
