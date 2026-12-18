import { useEffect, useRef, useState } from 'react';
import { X, CheckCircle2, XCircle, Star, Play, RotateCcw } from 'lucide-react';
import { useGame, sfx } from '../lib/store';

interface Mcq { q: string; opts: string[]; a: number }

function mathRounds(): Mcq[] {
  const out: Mcq[] = [];
  const ops = ['+', '−', '×'];
  for (let i = 0; i < 5; i++) {
    const op = ops[Math.floor(Math.random() * ops.length)];
    const a = 3 + Math.floor(Math.random() * 20);
    const b = 2 + Math.floor(Math.random() * 12);
    const ans = op === '+' ? a + b : op === '−' ? a - b : a * b;
    const opts = new Set<number>([ans]);
    while (opts.size < 4) opts.add(ans + (Math.floor(Math.random() * 11) - 5));
    const arr = [...opts].sort(() => Math.random() - 0.5);
    out.push({ q: `${a} ${op} ${b} = ?`, opts: arr.map(String), a: arr.indexOf(ans) });
  }
  return out;
}

const FEN_ROUNDS: Mcq[] = [
  { q: 'Su hangi sıcaklıkta donar?', opts: ['0°C', '10°C', '50°C', '100°C'], a: 0 },
  { q: 'Güneş sisteminin en büyük gezegeni hangisidir?', opts: ['Mars', 'Dünya', 'Jüpiter', 'Venüs'], a: 2 },
  { q: 'Bitkiler neyle beslenir?', opts: ['Güneş ışığı ve su', 'Şeker', 'Tuz', 'Kum'], a: 0 },
  { q: 'Ses en hızlı hangi ortamda yayılır?', opts: ['Boşluk', 'Su', 'Hava', 'Katılarda (demir)'], a: 3 },
  { q: 'Mıknatıs hangi metali çeker?', opts: ['Alüminyum', 'Demir', 'Bakır', 'Altın'], a: 1 },
];

const TURKCE_ROUNDS: Mcq[] = [
  { q: '"Kitap" sözcüğünün eş anlamlısı hangisidir?', opts: ['Defter', 'Külliyat', 'Sayfa', 'Kalem'], a: 1 },
  { q: 'Hangisi bir isimdir?', opts: ['Koşmak', 'Güzel', 'Ankara', 'Hızlı'], a: 2 },
  { q: '"Çok çalışkan bir öğrenci." cümlesinde sıfat hangisidir?', opts: ['Çok', 'Çalışkan', 'Bir', 'Öğrenci'], a: 1 },
  { q: 'Hangisi cümle sonuna konur?', opts: ['Virgül', 'Nokta', 'Ünlem', 'Soru işareti'], a: 1 },
  { q: '"Elma" sözcüğünde kaç ünlü harf vardır?', opts: ['1', '2', '3', '4'], a: 1 },
];

const ACT_META: Record<string, { title: string; desc: string }> = {
  matematik: { title: 'Sayı Avı', desc: '5 işlem sorusunu doğru cevapla!' },
  fen: { title: 'Gözlemci', desc: 'Fen sorularını cevapla, bilimi keşfet!' },
  turkce: { title: 'Kelime Avı', desc: 'Türkçe sorularını cevapla!' },
  muzik: { title: 'Ritim Hafızası', desc: 'Melodiyi dinle, aynısını çal!' },
};

// ---------------- MCQ oyunu ----------------
function McqGame({ rounds, onComplete }: { rounds: Mcq[]; onComplete: (stars: number) => void }) {
  const { sound } = useGame();
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [done, setDone] = useState(false);

  const pick = (idx: number) => {
    if (picked !== null) return;
    setPicked(idx);
    const ok = idx === rounds[i].a;
    if (ok) { setScore((s) => s + 1); sound(sfx.coin); } else sound(sfx.error);
    setTimeout(() => {
      if (i + 1 >= rounds.length) {
        setDone(true);
        const stars = score + (ok ? 1 : 0) >= 5 ? 3 : score + (ok ? 1 : 0) >= 3 ? 2 : 1;
        setTimeout(() => onComplete(stars), 900);
      } else {
        setI(i + 1);
        setPicked(null);
      }
    }, 900);
  };

  if (done) {
    return (
      <div className="text-center py-10">
        <div className="flex justify-center gap-1 mb-3">
          {[1, 2, 3].map((s) => (
            <Star key={s} size={36} className={s <= (score >= 5 ? 3 : score >= 3 ? 2 : 1) ? 'text-[#ffd166] fill-[#ffd166]' : 'text-[#c9d6e8]'} />
          ))}
        </div>
        <p className="text-lg font-black text-[#22304a]">{score} / {rounds.length} doğru!</p>
      </div>
    );
  }

  const r = rounds[i];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <span className="chip bg-[#e3f3ff] text-[#3b82c4]">Soru {i + 1} / {rounds.length}</span>
        <span className="chip bg-[#e4fbf3] text-[#24a98a]">Doğru: {score}</span>
        <div className="flex gap-1 ml-auto">
          {rounds.map((_, k) => (
            <span key={k} className={`w-2.5 h-2.5 rounded-full ${k < i ? 'bg-[#3ec9a7]' : k === i ? 'bg-[#ffd166]' : 'bg-[#e3eaf4]'}`} />
          ))}
        </div>
      </div>
      <div className="bg-[#f4f8ff] rounded-2xl p-5 text-center">
        <p className="text-2xl font-black text-[#22304a]">{r.q}</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {r.opts.map((o, idx) => {
          const isPicked = picked === idx;
          const isRight = idx === r.a;
          let cls = 'bg-white border-[#e3eaf4] text-[#22304a] hover:border-[#7c6cf0]';
          if (picked !== null) {
            if (isRight) cls = 'bg-[#e4fbf3] border-[#3ec9a7] text-[#157a5e]';
            else if (isPicked) cls = 'bg-[#ffe9ee] border-[#ff8fb1] text-[#c2185b]';
            else cls = 'bg-white border-[#e3eaf4] text-[#6c7a91]';
          }
          return (
            <button key={idx} onClick={() => pick(idx)} className={`border-2 rounded-2xl px-4 py-4 font-extrabold text-base flex items-center justify-center gap-2 transition-all ${cls}`}>
              {picked !== null && isRight && <CheckCircle2 size={18} />}
              {picked !== null && isPicked && !isRight && <XCircle size={18} />}
              {o}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------------- ritim hafızası ----------------
const PADS = [
  { color: '#ff8a5c', freq: 261.6 },
  { color: '#5aa9e6', freq: 329.6 },
  { color: '#3ec9a7', freq: 392.0 },
  { color: '#ffd166', freq: 523.3 },
];

function RhythmGame({ onComplete }: { onComplete: (stars: number) => void }) {
  const { sound } = useGame();
  const [seq, setSeq] = useState<number[]>([]);
  const [level, setLevel] = useState(1);
  const [input, setInput] = useState<number[]>([]);
  const [phase, setPhase] = useState<'idle' | 'showing' | 'input' | 'done'>('idle');
  const [lit, setLit] = useState<number | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const playPad = (idx: number, dur = 350) => {
    setLit(idx);
    sound(() => { /* tone */ });
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = PADS[idx].freq;
    g.gain.setValueAtTime(0.18, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur / 1000);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur / 1000);
    timers.current.push(setTimeout(() => setLit(null), dur));
  };

  const showSeq = (s: number[]) => {
    setPhase('showing');
    s.forEach((p, i) => timers.current.push(setTimeout(() => playPad(p), 500 + i * 550)));
    timers.current.push(setTimeout(() => { setPhase('input'); setInput([]); }, 500 + s.length * 550 + 200));
  };

  const start = () => {
    const s = [Math.floor(Math.random() * 4)];
    setSeq(s); setLevel(1);
    showSeq(s);
  };

  const press = (idx: number) => {
    if (phase !== 'input') return;
    playPad(idx, 250);
    const next = [...input, idx];
    setInput(next);
    if (next[next.length - 1] !== seq[next.length - 1]) {
      setPhase('done');
      sound(sfx.error);
      setTimeout(() => onComplete(level >= 4 ? 2 : 1), 900);
      return;
    }
    if (next.length === seq.length) {
      sound(sfx.coin);
      if (level >= 5) {
        setPhase('done');
        setTimeout(() => onComplete(3), 900);
      } else {
        const s = [...seq, Math.floor(Math.random() * 4)];
        setSeq(s); setLevel(level + 1);
        setPhase('showing');
        timers.current.push(setTimeout(() => showSeq(s), 700));
      }
    }
  };

  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-center gap-2">
        <span className="chip bg-[#f5eaff] text-[#7c4d9e]">Seviye {level} / 5</span>
        <span className="chip bg-[#e3f3ff] text-[#3b82c4]">
          {phase === 'showing' ? 'Dinle...' : phase === 'input' ? 'Sıra sende!' : phase === 'done' ? 'Bitti!' : 'Hazır mısın?'}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {PADS.map((p, i) => (
          <button
            key={i}
            onClick={() => press(i)}
            className="w-28 h-28 rounded-3xl transition-all duration-150"
            style={{
              background: p.color,
              opacity: lit === i ? 1 : 0.55,
              transform: lit === i ? 'scale(0.93)' : 'scale(1)',
              boxShadow: lit === i ? `0 0 30px ${p.color}` : '0 4px 0 rgba(0,0,0,.15)',
            }}
          />
        ))}
      </div>
      {phase === 'idle' && (
        <button className="btn btn-primary" onClick={start}><Play size={18} /> Başla</button>
      )}
      {phase === 'done' && (
        <button className="btn btn-secondary" onClick={start}><RotateCcw size={18} /> Tekrar Oyna</button>
      )}
    </div>
  );
}

// ---------------- ana bileşen ----------------
interface Props {
  classId: string;
  onComplete: (stars: number) => void;
  onClose: () => void;
}

export default function Activities({ classId, onComplete, onClose }: Props) {
  const meta = ACT_META[classId];
  const [rounds] = useState<Mcq[]>(() =>
    classId === 'matematik' ? mathRounds() : classId === 'fen' ? FEN_ROUNDS : TURKCE_ROUNDS
  );
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[#eef2f8]">
        <div className="min-w-0">
          <div className="text-[11px] font-extrabold tracking-wider text-[#7c6cf0] uppercase">Sınıf Etkinliği</div>
          <h2 className="text-lg font-black text-[#22304a] truncate">{meta.title}</h2>
        </div>
        <button className="icon-btn ml-auto" onClick={onClose} aria-label="Kapat"><X size={18} /></button>
      </div>
      <div className="flex-1 overflow-y-auto nice-scroll p-4">
        <p className="text-sm font-bold text-[#6c7a91] mb-4">{meta.desc}</p>
        {classId === 'muzik' ? <RhythmGame onComplete={onComplete} /> : <McqGame rounds={rounds} onComplete={onComplete} />}
      </div>
    </div>
  );
}
