import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface AuthContextValue { user: User | null; session: Session | null; isLoading: boolean; isConfigured: boolean; signOut: () => Promise<void>; }
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  useEffect(() => {
    if (!supabase) { setIsLoading(false); return; }
    supabase.auth.getSession()
      .then(({ data }) => setSession(data.session))
      .catch(error => console.error('Unable to restore Supabase session:', error))
      .finally(() => setIsLoading(false));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => { setSession(nextSession); setIsLoading(false); });
    return () => listener.subscription.unsubscribe();
  }, []);
  const signOut = async () => { if (supabase) await supabase.auth.signOut(); };
  return <AuthContext.Provider value={{ user: session?.user ?? null, session, isLoading, isConfigured: isSupabaseConfigured, signOut }}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
