import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, BackHandler } from 'react-native';
import { RegisterDraft } from '../types';

export type Tab = 'home' | 'credits' | 'training' | 'profile';

export type Route =
  | { name: 'onboarding' }
  | { name: 'login' }
  | { name: 'register' }
  | { name: 'selfie'; mode: 'register'; draft: RegisterDraft }
  | { name: 'selfie'; mode: 'login'; phone: string }
  | { name: 'selfie'; mode: 'verify' }
  | { name: 'verified' }
  | { name: 'tabs' }
  | { name: 'creditRequest'; verificationToken?: string }
  | { name: 'creditResult'; id: string }
  | { name: 'video'; id: string }
  | { name: 'chat' }
  | { name: 'advice' }
  | { name: 'support' }
  | { name: 'settings' }
  | { name: 'about' };

type Nav = {
  route: Route;
  tab: Tab;
  setTab: (t: Tab) => void;
  push: (r: Route) => void;
  replace: (r: Route) => void;
  reset: (r: Route) => void;
  pop: () => void;
};

const NavCtx = createContext<Nav | null>(null);

export function useNav(): Nav {
  const n = useContext(NavCtx);
  if (!n) throw new Error('useNav doit être utilisé dans <Router>');
  return n;
}

export function Router({ initial, render }: { initial: Route; render: (route: Route) => React.ReactNode }) {
  const [stack, setStack] = useState<Route[]>([initial]);
  const [tab, setTab] = useState<Tab>('home');
  const fade = useRef(new Animated.Value(1)).current;
  const route = stack[stack.length - 1];

  const push = useCallback((r: Route) => setStack((s) => [...s, r]), []);
  const replace = useCallback((r: Route) => setStack((s) => [...s.slice(0, -1), r]), []);
  const reset = useCallback((r: Route) => setStack([r]), []);
  const pop = useCallback(() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)), []);

  // Transition douce à chaque changement d'écran.
  const key = JSON.stringify(route);
  useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }).start();
  }, [key, fade]);

  // Bouton retour Android : retire l'écran, ou revient à l'onglet Accueil.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length > 1) {
        pop();
        return true;
      }
      if (route.name === 'tabs' && tab !== 'home') {
        setTab('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack.length, route.name, tab, pop]);

  const value = useMemo(() => ({ route, tab, setTab, push, replace, reset, pop }), [route, tab, push, replace, reset, pop]);

  return (
    <NavCtx.Provider value={value}>
      <Animated.View style={{ flex: 1, opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>
        {render(route)}
      </Animated.View>
    </NavCtx.Provider>
  );
}
