import { useCallback, useEffect, useState } from 'react';

import { supabase } from '@/lib/supabase';

export interface HistoryItem {
  id?: string | number;
  user_id?: string;
  url: string;
  created_at?: string;
}

interface UseSearchHistoryResult {
  history: HistoryItem[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useSearchHistory(userId: string | undefined): UseSearchHistoryResult {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = useCallback(async () => {
    if (!userId) {
      setHistory([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    // Try selecting ordered by created_at descending (newest first)
    const { data, error: queryError } = await supabase
      .from('search_history')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (queryError) {
      // Fallback query if created_at column is missing or ordering fails
      const fallback = await supabase
        .from('search_history')
        .select('*')
        .eq('user_id', userId);

      if (fallback.error) {
        console.error('Error fetching search history:', fallback.error.message);
        setError(fallback.error.message);
        setHistory([]);
      } else {
        setHistory(fallback.data || []);
      }
    } else {
      setHistory(data || []);
    }

    setLoading(false);
  }, [userId]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return {
    history,
    loading,
    error,
    refetch: fetchHistory,
  };
}
