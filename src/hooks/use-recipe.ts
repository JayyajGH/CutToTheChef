import { useEffect, useState } from 'react';

import { fetchRecipe } from '@/lib/parse-recipe';
import { Recipe } from '@/types/recipe';

interface UseRecipeResult {
  recipe: Recipe | null;
  loading: boolean;
  error: string | null;
}

export function useRecipe(url: string | undefined): UseRecipeResult {
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!url) return;

    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      setRecipe(null);

      try {
        const result = await fetchRecipe(url as string);
        if (!cancelled) setRecipe(result);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Something went wrong.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [url]);

  return { recipe, loading, error: url ? error : 'No recipe URL provided.' };
}
