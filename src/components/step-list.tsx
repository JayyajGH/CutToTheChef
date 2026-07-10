import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

interface StepListProps {
  steps: string[];
}

export function StepList({ steps }: StepListProps) {
  return (
    <ThemedView style={styles.container}>
      <ThemedText type="subtitle">Steps</ThemedText>
      {steps.map((step, index) => (
        <ThemedView key={index} style={styles.row}>
          <ThemedText type="smallBold" themeColor="textSecondary" style={styles.index}>
            {index + 1}.
          </ThemedText>
          <ThemedText style={styles.text}>{step}</ThemedText>
        </ThemedView>
      ))}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  index: {
    minWidth: 24,
  },
  text: {
    flex: 1,
  },
});
