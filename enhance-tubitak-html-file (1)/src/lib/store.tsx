import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { COINS_PER_LESSON, XP_PER_LESSON, levelFromXp, xpForLevel } from '../data/lessons';

export interface GameState {
  name: string;
  shirt: string; pants: string; hair: string; skin: string;
  guideName: string; guideColor: string;
  xp: number; coins: number;
  completed: string[];
  stars: Record<string, number>;
  built: string[];
  blocks: Record<string, number>;
  placed: Record<string, Record<number, string>>;
  drafts: Record<string, string>;
  muted: boolean;
  seenIntro: boolean;
  quizDone: boolean;
  acts: Record<string, number>;
}

const SAVE_KEY = 'kod-mahallesi-v2';

export function defaultState(): GameState {
  return {
    name: 'Kâşif',
    shirt: '#ff8a5c', pants: '#4a6fa5', hair: '#5b3a29', skin: '#f3c39a',
    guideName: 'Piko', guideColor: '#7c6cf0',
    xp: 0, coins: 40,
    completed: [], stars: {}, built: [],
    blocks: { tugla: 6, cam: 0, kapi: 0, kiremit: 0 },
    placed: {}, drafts: {},
    muted: false, seenIntro: false, quizDone: false, acts: {},
  };
}

function loadSave(): GameState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultState();
    const data = JSON.parse(raw);
    return { ...defaultState(), ...data };
  } catch { return defaultState(); }
}

// ---------------- ses ----------------
let actx: AudioContext | null = null;
function ac(): AudioContext | null {
  if (actx) { if (actx.state === 'suspended') actx.resume(); return actx; }
  try { actx = new (window.AudioContext || (window as any).webkitAudioContext)(); } catch { actx = null; }
  return actx;
}
function tone(freq: number, dur = 0.12, type: OscillatorType = 'sine', vol = 0.15, when = 0) {
  const ctx = ac(); if (!ctx) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(t); o.stop(t + dur);
}
export const sfx = {
  click: () => tone(660, 0.07, 'triangle', 0.1),
  step: () => tone(220, 0.05, 'square', 0.04),
  bump: () => tone(120, 0.15, 'sawtooth', 0.12),
  coin: () => { tone(880, 0.08, 'square', 0.08); tone(1320, 0.12, 'square', 0.08, 0.07); },
  win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.14, i * 0.1)); },
  error: () => tone(180, 0.2, 'sawtooth', 0.1),
  build: () => { tone(392, 0.1, 'triangle', 0.12); tone(523, 0.1, 'triangle', 0.12, 0.09); tone(659, 0.16, 'triangle', 0.12, 0.18); },
  jump: () => tone(440, 0.1, 'sine', 0.08),
  pop: () => tone(520, 0.06, 'triangle', 0.1),
};

// ---------------- context ----------------
interface Toast { id: number; text: string; icon?: string }
interface Store {
  state: GameState;
  set: (patch: Partial<GameState>) => void;
  toast: (text: string) => void;
  toasts: Toast[];
  completeLesson: (id: string, stars: number) => { xp: number; coins: number; isNew: boolean };
  addXp: (n: number) => void;
  addCoins: (n: number) => void;
  spendCoins: (n: number) => boolean;
  buyBlock: (id: string, price: number) => boolean;
  placeBlock: (classId: string, slotIdx: number, type: string) => boolean;
  resetGame: () => void;
  level: number;
  xpInLevel: number;
  xpToNext: number;
  sound: (fn: () => void) => void;
}

const Ctx = createContext<Store | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<GameState>(loadSave);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);

  useEffect(() => {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* yoksay */ }
  }, [state]);

  const set = useCallback((patch: Partial<GameState>) => setState((s) => ({ ...s, ...patch })), []);

  const toast = useCallback((text: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3400);
  }, []);

  const sound = useCallback((fn: () => void) => { if (!state.muted) fn(); }, [state.muted]);

  const completeLesson = useCallback((id: string, stars: number) => {
    let xp = 0, coins = 0, isNew = false;
    setState((s) => {
      isNew = !s.completed.includes(id);
      const prevStars = s.stars[id] ?? 0;
      const newStars = Math.max(prevStars, stars);
      const gain = isNew ? XP_PER_LESSON + stars * 5 : Math.max(0, (newStars - prevStars) * 5);
      const cgain = isNew ? COINS_PER_LESSON + stars * 5 : 0;
      xp = gain; coins = cgain;
      return {
        ...s,
        xp: s.xp + gain,
        coins: s.coins + cgain,
        completed: isNew ? [...s.completed, id] : s.completed,
        stars: { ...s.stars, [id]: newStars },
      };
    });
    return { xp, coins, isNew };
  }, []);

  const addXp = useCallback((n: number) => setState((s) => ({ ...s, xp: s.xp + n })), []);
  const addCoins = useCallback((n: number) => setState((s) => ({ ...s, coins: s.coins + n })), []);
  const spendCoins = useCallback((n: number) => {
    let ok = false;
    setState((s) => { if (s.coins >= n) { ok = true; return { ...s, coins: s.coins - n }; } return s; });
    return ok;
  }, []);
  const buyBlock = useCallback((id: string, price: number) => {
    let ok = false;
    setState((s) => {
      if (s.coins >= price) { ok = true; return { ...s, coins: s.coins - price, blocks: { ...s.blocks, [id]: (s.blocks[id] ?? 0) + 1 } }; }
      return s;
    });
    return ok;
  }, []);
  const placeBlock = useCallback((classId: string, slotIdx: number, type: string) => {
    let ok = false;
    setState((s) => {
      if ((s.blocks[type] ?? 0) > 0) {
        ok = true;
        return {
          ...s,
          blocks: { ...s.blocks, [type]: s.blocks[type] - 1 },
          placed: { ...s.placed, [classId]: { ...(s.placed[classId] ?? {}), [slotIdx]: type } },
        };
      }
      return s;
    });
    return ok;
  }, []);
  const resetGame = useCallback(() => {
    setState(defaultState());
    try { localStorage.removeItem(SAVE_KEY); } catch { /* yoksay */ }
  }, []);

  const level = levelFromXp(state.xp);
  const xpInLevel = state.xp - xpForLevel(level);
  const xpToNext = xpForLevel(level + 1) - xpForLevel(level);

  const value: Store = {
    state, set, toast, toasts, completeLesson, addXp, addCoins, spendCoins,
    buyBlock, placeBlock, resetGame, level, xpInLevel, xpToNext, sound,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useGame(): Store {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useGame GameProvider dışında');
  return ctx;
}
