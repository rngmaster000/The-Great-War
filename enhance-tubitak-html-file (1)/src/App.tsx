import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Play, User, ShoppingBag, HelpCircle, Settings as SettingsIcon, Coins, BookOpen,
  ClipboardList, Bot, X, ArrowUp, Sparkles, Code2, Hammer, GraduationCap,
} from 'lucide-react';
import { GameProvider, useGame, sfx } from './lib/store';
import World3D, { type MoveVec } from './components/World3D';
import ModalRoot, { type ModalState } from './components/Modals';
import { CLASSES } from './data/lessons';
import { RobotIcon } from './components/BlockCoding';

// ---------------- mini çocuk avatarı ----------------
function KidAvatar({ shirt, size = 34 }: { shirt: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48">
      <rect x="14" y="22" width="20" height="18" rx="5" fill={shirt} />
      <rect x="17" y="6" width="14" height="16" rx="6" fill="#f3c39a" />
      <path d="M17 10 a7 7 0 0 1 14 0 l0 3 -14 0 z" fill="#5b3a29" />
      <circle cx="21" cy="14" r="1.6" fill="#22304a" />
      <circle cx="27" cy="14" r="1.6" fill="#22304a" />
      <path d="M21 18 q3 2.5 6 0" stroke="#22304a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

// ---------------- joystick ----------------
function Joystick({ moveRef }: { moveRef: React.MutableRefObject<MoveVec> }) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const baseRef = useRef<HTMLDivElement>(null);
  const activeId = useRef<number | null>(null);

  const update = (clientX: number, clientY: number) => {
    const base = baseRef.current; if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    let dx = clientX - cx, dy = clientY - cy;
    const d = Math.hypot(dx, dy);
    const max = 38;
    if (d > max) { dx = (dx / d) * max; dy = (dy / d) * max; }
    setKnob({ x: dx, y: dy });
    moveRef.current = { x: dx / max, y: -dy / max, jump: moveRef.current.jump };
  };
  const reset = () => { setKnob({ x: 0, y: 0 }); moveRef.current = { x: 0, y: 0, jump: moveRef.current.jump }; };

  return (
    <div
      ref={baseRef}
      className="absolute bottom-5 left-5 w-28 h-28 rounded-full bg-white/25 backdrop-blur-sm border-2 border-white/50 hidden [@media(pointer:coarse)]:flex items-center justify-center"
      style={{ touchAction: 'none' }}
      onPointerDown={(e) => { activeId.current = e.pointerId; (e.target as HTMLElement).setPointerCapture(e.pointerId); update(e.clientX, e.clientY); }}
      onPointerMove={(e) => { if (activeId.current === e.pointerId) update(e.clientX, e.clientY); }}
      onPointerUp={() => { activeId.current = null; reset(); }}
      onPointerCancel={() => { activeId.current = null; reset(); }}
    >
      <div className="w-12 h-12 rounded-full bg-white/80 shadow-lg" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  );
}

// ---------------- başlangıç ekranı ----------------
function StartScreen({ onStart, onCustomize }: { onStart: () => void; onCustomize: () => void }) {
  const { state } = useGame();
  const hasSave = state.xp > 0 || state.completed.length > 0;
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: 'linear-gradient(180deg,#2f7fd0 0%,#63b3e8 32%,#a8dcf7 58%,#e6f7ff 78%,#f4fbff 100%)' }}>
      {/* güneş */}
      <div className="absolute top-[6%] right-[12%] w-40 h-40 rounded-full"
        style={{ background: 'radial-gradient(circle,rgba(255,255,245,1) 0%,rgba(255,246,200,.95) 22%,rgba(255,236,170,.35) 48%,rgba(255,236,170,0) 70%)' }} />
      {/* uzak tepeler */}
      <div className="absolute bottom-[16%] inset-x-0 h-[26%] opacity-70">
        <div className="absolute bottom-0 left-[-6%] w-[46%] h-[70%] rounded-t-[50%]" style={{ background: 'linear-gradient(180deg,#8ec9a0,#6fae7a)' }} />
        <div className="absolute bottom-0 left-[26%] w-[52%] h-[92%] rounded-t-[50%]" style={{ background: 'linear-gradient(180deg,#9ad3aa,#7fbb8a)' }} />
        <div className="absolute bottom-0 right-[-8%] w-[48%] h-[64%] rounded-t-[50%]" style={{ background: 'linear-gradient(180deg,#84c296,#5f9e6e)' }} />
      </div>
      {/* mahalle silüeti */}
      <div className="absolute bottom-[20%] inset-x-0 h-[16%] flex items-end justify-center gap-[2%] opacity-90">
        {[
          { w: 64, h: 70, c: '#f7e8c9', r: '#b5654a' },
          { w: 52, h: 96, c: '#cfe8f7', r: '#9e5a44' },
          { w: 74, h: 60, c: '#f7d6d6', r: '#c2704f' },
          { w: 46, h: 110, c: '#d6f0e0', r: '#8f5a46' },
          { w: 66, h: 78, c: '#e6ddf5', r: '#b5654a' },
          { w: 54, h: 64, c: '#fdf3d8', r: '#9e5a44' },
        ].map((b, i) => (
          <div key={i} className="relative" style={{ width: b.w, height: b.h }}>
            <div className="absolute inset-x-0 bottom-0 rounded-sm" style={{ height: '100%', background: b.c, boxShadow: 'inset -6px 0 0 rgba(0,0,0,.06)' }}>
              {Array.from({ length: Math.floor(b.h / 22) }).map((_, r) => (
                <div key={r} className="flex justify-center gap-1.5" style={{ marginTop: 8 }}>
                  {Array.from({ length: Math.max(2, Math.floor(b.w / 20)) }).map((_, c) => (
                    <span key={c} className="block w-2.5 h-3 rounded-[2px]" style={{ background: 'rgba(120,180,220,.85)' }} />
                  ))}
                </div>
              ))}
            </div>
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-0 h-0"
              style={{ borderLeft: `${b.w / 2 + 6}px solid transparent`, borderRight: `${b.w / 2 + 6}px solid transparent`, borderBottom: `14px solid ${b.r}` }} />
          </div>
        ))}
      </div>
      {/* bulutlar */}
      <div className="absolute top-[12%] left-[6%] w-40 h-12 rounded-full bg-white/85 blur-[2px] anim-floaty" />
      <div className="absolute top-[24%] right-[16%] w-52 h-14 rounded-full bg-white/75 blur-[2px] anim-floaty" style={{ animationDelay: '1s' }} />
      <div className="absolute top-[38%] left-[18%] w-28 h-9 rounded-full bg-white/65 blur-[2px] anim-floaty" style={{ animationDelay: '2s' }} />
      <div className="absolute top-[8%] left-[42%] w-24 h-8 rounded-full bg-white/60 blur-[2px] anim-floaty" style={{ animationDelay: '1.6s' }} />
      {/* zemin */}
      <div className="absolute bottom-0 inset-x-0 h-[22%]" style={{ background: 'linear-gradient(180deg,#8fd07a,#63ad55 60%,#4f9445)' }} />
      <div className="absolute bottom-[20%] inset-x-0 h-6" style={{ background: 'linear-gradient(180deg,#dcd6c8,#c6bfaf)' }} />
      <div className="absolute bottom-[16%] left-1/2 -translate-x-1/2 w-[80%] h-6 rounded-full" style={{ background: 'linear-gradient(180deg,#6b7480,#4e5661)' }} />
      <div className="absolute bottom-[16%] left-1/2 -translate-x-1/2 w-[80%] h-6 flex items-center justify-center gap-6 opacity-80">
        {Array.from({ length: 12 }).map((_, i) => <span key={i} className="block w-8 h-1 rounded-full bg-[#fff6d8]" />)}
      </div>

      <div className="relative z-10 h-full flex flex-col items-center justify-center px-4 pb-[14%]">
        <div className="flex items-end gap-4 mb-2">
          <div className="anim-floaty"><RobotIcon size={72} color="#7c6cf0" /></div>
          <KidAvatar shirt={state.shirt} size={64} />
        </div>
        <h1 className="text-5xl md:text-7xl font-black text-[#22304a] tracking-tight text-center" style={{ textShadow: '0 3px 0 rgba(255,255,255,.6)' }}>
          Kod <span className="text-[#ff7a45]">Mahallesi</span>
        </h1>
        <p className="mt-3 text-lg md:text-xl font-extrabold text-[#3b82c4] text-center max-w-xl">
          Bloklarla kodla, Python öğren, okulunu inşa et!
        </p>

        <div className="flex flex-wrap justify-center gap-2 mt-5 max-w-lg">
          {[
            { icon: <Sparkles size={14} />, text: '3B Mahalle' },
            { icon: <Code2 size={14} />, text: '10 Blok Dersi' },
            { icon: <BookOpen size={14} />, text: '43 Python Dersi' },
            { icon: <Hammer size={14} />, text: 'Okul İnşası' },
            { icon: <GraduationCap size={14} />, text: 'JS · SQL · Web' },
          ].map((f) => (
            <span key={f.text} className="chip bg-white/85 text-[#22304a] shadow-sm">{f.icon}{f.text}</span>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mt-8">
          <button className="btn btn-primary !text-lg !px-10 !py-4" onClick={onStart}>
            <Play size={22} /> {hasSave ? 'Devam Et' : 'Oyuna Başla'}
          </button>
          <button className="btn btn-secondary !text-lg !px-8 !py-4" onClick={onCustomize}>
            <User size={22} /> Karakterini Tasarla
          </button>
        </div>

        <p className="mt-8 text-xs font-bold text-[#6c7a91]">TÜBİTAK 2204-A projesi · Kod Mahallesi v2</p>
      </div>
    </div>
  );
}

// ---------------- oyun ekranı ----------------
const PIKO_TIPS = [
  'WASD ile yürüyebilir, boşlukla zıplayabilirsin!',
  'Okullara yaklaşınca E tuşuna bas.',
  'Ders bitirince XP ve para kazanırsın.',
  'Marketten blok alıp okullarını inşa edebilirsin.',
  'Fareyi sürükleyerek kamerayı çevirebilirsin.',
  'Ders Merkezi butonundan tüm derslere ulaşabilirsin!',
];

function GameScreen() {
  const { state, set, completeLesson, addXp, addCoins, sound, level, xpInLevel, xpToNext } = useGame();
  const [modal, setModal] = useState<ModalState>({ type: 'none' });
  const [nearClass, setNearClass] = useState<string | null>(null);
  const [tipIdx, setTipIdx] = useState(0);
  const [bubbleOpen, setBubbleOpen] = useState(true);
  const moveRef = useRef<MoveVec>({ x: 0, y: 0, jump: false });

  const open = useCallback((m: ModalState) => { sound(sfx.click); setModal(m); }, [sound]);
  const close = useCallback(() => setModal({ type: 'none' }), []);

  useEffect(() => {
    const id = setInterval(() => setTipIdx((i) => (i + 1) % PIKO_TIPS.length), 9000);
    return () => clearInterval(id);
  }, []);

  const onInteract = useCallback((classId: string) => {
    if (state.built.includes(classId)) open({ type: 'class', classId });
    else open({ type: 'build', classId });
  }, [state.built, open]);

  const onLessonComplete = useCallback((lessonId: string, title: string, stars: number) => {
    const res = completeLesson(lessonId, stars);
    setModal({ type: 'success', title, stars, xp: res.xp, coins: res.coins, isNew: res.isNew });
  }, [completeLesson]);

  const onActivityComplete = useCallback((classId: string, stars: number) => {
    const prev = state.acts[classId] ?? 0;
    const best = Math.max(prev, stars);
    const xp = 20 + stars * 5;
    const coins = 15 + stars * 5;
    set({ acts: { ...state.acts, [classId]: best } });
    addXp(xp); addCoins(coins);
    setModal({ type: 'success', title: 'Sınıf etkinliği', stars, xp, coins, isNew: true });
  }, [state.acts, set, addXp, addCoins]);

  const nearCls = nearClass ? CLASSES.find((c) => c.id === nearClass) : null;
  const bubbleText = nearCls
    ? state.built.includes(nearCls.id)
      ? `${nearCls.name} burada! E'ye basarak içeri gir.`
      : `${nearCls.name} inşaat halinde. E'ye basarak inşaata başla!`
    : PIKO_TIPS[tipIdx];

  return (
    <div className="absolute inset-0">
      <World3D
        built={state.built}
        placed={state.placed}
        look={{ shirt: state.shirt, pants: state.pants, hair: state.hair, skin: state.skin, guideColor: state.guideColor }}
        paused={modal.type !== 'none'}
        moveRef={moveRef}
        onInteract={onInteract}
        onNearChange={setNearClass}
      />

      {/* HUD üst */}
      <div className="absolute top-0 inset-x-0 p-3 flex items-start gap-2 pointer-events-none">
        <div className="hud-pill pointer-events-auto">
          <KidAvatar shirt={state.shirt} size={30} />
          <div className="leading-tight">
            <div className="text-[13px]">{state.name}</div>
            <div className="text-[10px] text-[#6c7a91] font-extrabold">SEVİYE {level}</div>
          </div>
          <div className="w-24 md:w-32">
            <div className="xp-bar"><div className="xp-fill" style={{ width: `${Math.min(100, (xpInLevel / xpToNext) * 100)}%` }} /></div>
            <div className="text-[10px] font-extrabold text-[#6c7a91] mt-0.5">{state.xp} XP</div>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2 pointer-events-auto">
          <span className="hud-pill">
            <Coins size={16} className="text-[#f2b134]" />
            {state.coins}
          </span>
          <button className="icon-btn" title="Ders Merkezi" onClick={() => open({ type: 'hub' })}><BookOpen size={19} /></button>
          <button className="icon-btn" title="Market" onClick={() => open({ type: 'shop' })}><ShoppingBag size={19} /></button>
          <button className="icon-btn" title="Karakter" onClick={() => open({ type: 'customize' })}><User size={19} /></button>
          <button className="icon-btn" title="Değerlendirme" onClick={() => open({ type: 'quiz' })}><ClipboardList size={19} /></button>
          <button className="icon-btn" title="Yardım" onClick={() => open({ type: 'help' })}><HelpCircle size={19} /></button>
          <button className="icon-btn" title="Ayarlar" onClick={() => open({ type: 'settings' })}><SettingsIcon size={19} /></button>
        </div>
      </div>

      {/* Piko baloncuğu */}
      {bubbleOpen && (
        <div className="absolute top-[74px] left-1/2 -translate-x-1/2 max-w-[92vw] pointer-events-auto anim-slideup">
          <div className="bg-white rounded-2xl shadow-xl px-4 py-3 flex items-center gap-3 border-2 border-[#eef2f8]">
            <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: state.guideColor }}>
              <Bot size={20} color="#fff" />
            </span>
            <p className="text-sm font-extrabold text-[#22304a]">{bubbleText}</p>
            <button className="shrink-0 text-[#c9d6e8] hover:text-[#6c7a91]" onClick={() => setBubbleOpen(false)} aria-label="Kapat">
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* etkileşim */}
      {nearCls && modal.type === 'none' && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 pointer-events-none">
          <button
            className="btn btn-primary pointer-events-auto"
            style={{ animation: 'pulseRing 1.4s ease-out infinite' }}
            onClick={() => onInteract(nearCls.id)}
          >
            <span className="bg-white/25 rounded-md px-2 py-0.5 font-black">E</span>
            {state.built.includes(nearCls.id) ? `${nearCls.name}'na Gir` : 'İnşaata Başla'}
          </button>
        </div>
      )}

      {/* dokunmatik kontroller */}
      <Joystick moveRef={moveRef} />
      <button
        className="absolute bottom-5 right-5 w-16 h-16 rounded-full bg-white/70 backdrop-blur-sm border-2 border-white/60 shadow-lg hidden [@media(pointer:coarse)]:flex items-center justify-center active:scale-95"
        style={{ touchAction: 'none' }}
        onPointerDown={() => { moveRef.current.jump = true; }}
        aria-label="Zıpla"
      >
        <ArrowUp size={28} className="text-[#22304a]" />
      </button>

      {/* masaüstü ipucu */}
      <div className="absolute bottom-3 right-3 hidden [@media(pointer:fine)]:block text-[11px] font-extrabold text-white/90 bg-[#22304a]/40 rounded-full px-3 py-1.5 backdrop-blur-sm">
        WASD yürü · Boşluk zıpla · E etkileşim · Sürükle kamera
      </div>

      {/* bildirimler */}
      <div className="absolute bottom-24 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-none z-40">
        {state && <Toasts />}
      </div>

      <ModalRoot modal={modal} open={open} close={close} onLessonComplete={onLessonComplete} onActivityComplete={onActivityComplete} />
    </div>
  );
}

function Toasts() {
  const { toasts } = useGame();
  return (
    <>
      {toasts.map((t) => (
        <div key={t.id} className="toast">
          <Sparkles size={16} className="text-[#ffd166]" />
          {t.text}
        </div>
      ))}
    </>
  );
}

// ---------------- kök ----------------
function AppInner() {
  const { state, set, sound } = useGame();
  const [screen, setScreen] = useState<'start' | 'game'>('start');
  const [modal, setModal] = useState<ModalState>({ type: 'none' });
  const pendingStart = useRef(false);

  const startGame = () => {
    sound(sfx.pop);
    if (!state.seenIntro) {
      pendingStart.current = true;
      set({ seenIntro: true });
      setModal({ type: 'customize' });
    } else {
      setScreen('game');
    }
  };

  const closeModal = () => {
    setModal({ type: 'none' });
    if (pendingStart.current) {
      pendingStart.current = false;
      setScreen('game');
    }
  };

  if (screen === 'start') {
    return (
      <>
        <StartScreen onStart={startGame} onCustomize={() => setModal({ type: 'customize' })} />
        <ModalRoot
          modal={modal}
          open={setModal}
          close={closeModal}
          onLessonComplete={() => {}}
          onActivityComplete={() => {}}
        />
      </>
    );
  }
  return <GameScreen />;
}

export default function App() {
  return (
    <GameProvider>
      <AppInner />
    </GameProvider>
  );
}
