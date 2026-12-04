import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError, isValidCredit } from '../api/client';
import { getJSON, getToken, KEYS, removeKeys, setJSON, setToken } from '../storage';
import { ChatMessage, Credit, CreditInput, User } from '../types';

type Ctx = {
  ready: boolean;
  onboarded: boolean;
  user: User | null;
  token: string | null;
  credits: Credit[];
  chat: ChatMessage[];
  chatBusy: boolean;
  suggestions: string[];
  watched: string[];
  lastPhone: string | null;
  hasNewAdvice: boolean;
  completeOnboarding: () => void;
  setSession: (user: User, token: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshCredits: () => Promise<void>;
  submitCredit: (input: CreditInput) => Promise<Credit>;
  sendChat: (text: string) => Promise<void>;
  markAdviceSeen: () => void;
  markWatched: (id: string) => void;
};

const AppCtx = createContext<Ctx | null>(null);

export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp doit être utilisé dans <AppProvider>');
  return c;
}

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [token, setTokenState] = useState<string | null>(null);
  const [credits, setCredits] = useState<Credit[]>([]);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [chatBusy, setChatBusy] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [watched, setWatched] = useState<string[]>([]);
  const [lastPhone, setLastPhone] = useState<string | null>(null);
  const [hasNewAdvice, setHasNewAdvice] = useState(true);
  const tokenRef = useRef<string | null>(null);
  tokenRef.current = token;

  // Chargement initial depuis le téléphone (fonctionne hors connexion).
  useEffect(() => {
    (async () => {
      const [tok, u, ob, cr, ch, wa, lp] = await Promise.all([
        getToken(),
        getJSON<User | null>(KEYS.user, null),
        getJSON<boolean>(KEYS.onboarded, false),
        getJSON<Credit[]>(KEYS.credits, []),
        getJSON<ChatMessage[]>(KEYS.chat, []),
        getJSON<string[]>(KEYS.watched, []),
        getJSON<string | null>(KEYS.lastPhone, null),
      ]);
      if (tok && u) {
        setTokenState(tok);
        setUser(u);
        setCredits(Array.isArray(cr) ? cr.filter(isValidCredit) : []);
      }
      setOnboarded(ob);
      setChat(ch);
      setWatched(wa);
      setLastPhone(lp);
      setReady(true);

      // Rafraîchit en arrière-plan ; une session expirée déconnecte proprement.
      if (tok && u) {
        try {
          const items = await api.listCredits(tok);
          setCredits(items);
          setJSON(KEYS.credits, items);
        } catch (e) {
          if (e instanceof ApiError && e.kind === 'auth') {
            await setToken(null);
            await removeKeys([KEYS.user, KEYS.credits]);
            setTokenState(null);
            setUser(null);
            setCredits([]);
          }
        }
      }
    })();
  }, []);

  const completeOnboarding = useCallback(() => {
    setOnboarded(true);
    setJSON(KEYS.onboarded, true);
  }, []);

  const setSession = useCallback(async (u: User, t: string) => {
    await setToken(t);
    setTokenState(t);
    setUser(u);
    setLastPhone(u.phone);
    setCredits([]);
    await setJSON(KEYS.user, u);
    await setJSON(KEYS.lastPhone, u.phone);
    await setJSON(KEYS.credits, []);
    setOnboarded(true);
    setJSON(KEYS.onboarded, true);
    try {
      const items = await api.listCredits(t);
      setCredits(items);
      setJSON(KEYS.credits, items);
    } catch {
      /* première connexion sans réseau stable : la liste se rechargera plus tard */
    }
  }, []);

  const logout = useCallback(async () => {
    await setToken(null);
    await removeKeys([KEYS.user, KEYS.credits, KEYS.chat]);
    setTokenState(null);
    setUser(null);
    setCredits([]);
    setChat([]);
  }, []);

  const refreshCredits = useCallback(async () => {
    const t = tokenRef.current;
    if (!t) return;
    const items = await api.listCredits(t);
    setCredits(items);
    setJSON(KEYS.credits, items);
  }, []);

  const submitCredit = useCallback(async (input: CreditInput) => {
    const t = tokenRef.current;
    if (!t) throw new ApiError('auth', 'Veuillez vous inscrire pour faire une demande.');
    const credit = await api.createCredit(t, input);
    setCredits((prev) => {
      const next = [credit, ...prev.filter((c) => c.id !== credit.id)];
      setJSON(KEYS.credits, next);
      return next;
    });
    setHasNewAdvice(true);
    return credit;
  }, []);

  const sendChat = useCallback(async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const mine: ChatMessage = { id: uid(), role: 'user', text: clean };
    setChat((prev) => [...prev, mine]);
    setChatBusy(true);
    let answer: ChatMessage;
    try {
      const r = await api.chat(clean);
      answer = { id: uid(), role: 'assistant', text: r.text, isAdvice: r.isAdvice };
      if (r.suggestions.length) setSuggestions(r.suggestions);
      if (r.isAdvice) setHasNewAdvice(true);
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : 'Je ne peux pas répondre pour le moment. Réessayez.';
      answer = { id: uid(), role: 'assistant', text: msg, error: true };
    }
    setChat((prev) => {
      const next = [...prev, answer].slice(-60);
      setJSON(KEYS.chat, next.filter((m) => !m.error));
      return next;
    });
    setChatBusy(false);
  }, []);

  const markAdviceSeen = useCallback(() => setHasNewAdvice(false), []);

  const markWatched = useCallback((id: string) => {
    setWatched((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      setJSON(KEYS.watched, next);
      return next;
    });
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      ready, onboarded, user, token, credits, chat, chatBusy, suggestions, watched, lastPhone, hasNewAdvice,
      completeOnboarding, setSession, logout, refreshCredits, submitCredit, sendChat, markAdviceSeen, markWatched,
    }),
    [ready, onboarded, user, token, credits, chat, chatBusy, suggestions, watched, lastPhone, hasNewAdvice,
      completeOnboarding, setSession, logout, refreshCredits, submitCredit, sendChat, markAdviceSeen, markWatched],
  );

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
