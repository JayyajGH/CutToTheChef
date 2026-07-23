import type { Session, User } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { supabase } from '@/lib/supabase';

// Supabase's default (implicit) flow returns tokens as a URL fragment, e.g.
// cuttothechef://login#access_token=...&refresh_token=...
const redirectTo = Linking.createURL('login');

function extractUrlParams(url: string): URLSearchParams {
  const fragmentIndex = url.indexOf('#');
  const queryIndex = url.indexOf('?');
  const paramsIndex = fragmentIndex !== -1 ? fragmentIndex : queryIndex;
  return new URLSearchParams(paramsIndex === -1 ? '' : url.slice(paramsIndex + 1));
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  loading: boolean;
  sendMagicLink: (email: string) => Promise<{ error: string | null }>;
  completeSessionFromUrl: (url: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    // Supabase recommends pausing/resuming token auto-refresh based on
    // whether the app is in the foreground, since native apps aren't
    // guaranteed to keep timers running in the background.
    const appStateSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        supabase.auth.startAutoRefresh();
      } else {
        supabase.auth.stopAutoRefresh();
      }
    });

    return () => {
      subscription.subscription.unsubscribe();
      appStateSubscription.remove();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      async sendMagicLink(email: string) {
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: redirectTo },
        });
        return { error: error?.message ?? null };
      },
      async completeSessionFromUrl(url: string) {
        const params = extractUrlParams(url);
        const errorDescription = params.get('error_description') ?? params.get('error');
        if (errorDescription) {
          return { error: errorDescription };
        }
        const accessToken = params.get('access_token');
        const refreshToken = params.get('refresh_token');
        if (!accessToken || !refreshToken) {
          return { error: null };
        }
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        return { error: error?.message ?? null };
      },
      async signOut() {
        await supabase.auth.signOut();
      },
    }),
    [session, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
