import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, RotateCcw, X, Lightbulb, Terminal, CheckCircle2, AlertCircle, Eraser } from 'lucide-react';
import type { PyLesson } from '../data/lessons';
import { PY_UNITS } from '../data/lessons';
import { runPython, type RobotStep } from '../lib/interpreter';
import { useGame, sfx } from '../lib/store';
import { RobotGrid } from './BlockCoding';

// ---------------- sözdizimi vurgulama ----------------
const KEYWORDS = new Set(['for', 'while', 'if', 'elif', 'else', 'def', 'class', 'return', 'import', 'from', 'as', 'try', 'except', 'finally', 'pass', 'break', 'continue', 'and', 'or', 'not', 'in', 'is', 'lambda', 'True', 'False', 'None', 'raise', 'with', 'global']);
const BUILTINS = new Set(['print', 'forward', 'turn_left', 'turn_right', 'wall_ahead', 'at_goal', 'len', 'str', 'int', 'float', 'list', 'dict', 'set', 'range', 'sum', 'min', 'max', 'abs', 'round', 'sorted', 'reversed', 'enumerate', 'zip', 'any', 'all', 'map', 'filter', 'bool', 'math', 'sqrt']);

function highlightPython(code: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let i = 0, key = 0;
  while (i < code.length) {
    const c = code[i];
    // yorum
    if (c === '#') {
      let j = i; while (j < code.length && code[j] !== '\n') j++;
      out.push(<span key={key++} className="tok-com">{code.slice(i, j)}</span>);
      i = j; continue;
    }
    // f-string veya metin
    if ((c === 'f' || c === 'F') && (code[i + 1] === '"' || code[i + 1] === "'")) {
      const q = code[i + 1]; let j = i + 2;
      while (j < code.length && code[j] !== q) { if (code[j] === '\\') j++; j++; }
      j = Math.min(j + 1, code.length);
      out.push(<span key={key++} className="tok-str">{code.slice(i, j)}</span>);
      i = j; continue;
    }
    if (c === '"' || c === "'") {
      const q = c; let j = i + 1;
      while (j < code.length && code[j] !== q) { if (code[j] === '\\') j++; j++; }
      j = Math.min(j + 1, code.length);
      out.push(<span key={key++} className="tok-str">{code.slice(i, j)}</span>);
      i = j; continue;
    }
    // sayı
    if (/[0-9]/.test(c)) {
      let j = i; while (j < code.length && /[0-9.]/.test(code[j])) j++;
      out.push(<span key={key++} className="tok-num">{code.slice(i, j)}</span>);
      i = j; continue;
    }
    // isim
    if (/[A-Za-z_]/.test(c)) {
      let j = i; while (j < code.length && /[A-Za-z0-9_]/.test(code[j])) j++;
      const word = code.slice(i, j);
      const nextNonSpace = code.slice(j).match(/^\s*(\()?/);
      const isCall = nextNonSpace && nextNonSpace[1] === '(';
      if (KEYWORDS.has(word)) out.push(<span key={key++} className="tok-kw">{word}</span>);
      else if (BUILTINS.has(word) || isCall) out.push(<span key={key++} className="tok-fn">{word}</span>);
      else out.push(<span key={key++}>{word}</span>);
      i = j; continue;
    }
    out.push(<span key={key++} className="tok-op">{c}</span>);
    i++;
  }
  return out;
}

// ---------------- kod editörü ----------------
function CodeEditor({ value, onChange, height = 260 }: { value: string; onChange: (v: string) => void; height?: number }) {
  const taRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const highlighted = useMemo(() => highlightPython(value), [value]);
  const lineCount = value.split('\n').length;

  const syncScroll = () => {
    const ta = taRef.current; if (!ta) return;
    if (preRef.current) { preRef.current.scrollTop = ta.scrollTop; preRef.current.scrollLeft = ta.scrollLeft; }
    if (gutterRef.current) gutterRef.current.scrollTop = ta.scrollTop;
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.currentTarget;
      const { selectionStart: s, selectionEnd: en } = ta;
      const nv = value.slice(0, s) + '    ' + value.slice(en);
      onChange(nv);
      requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s + 4; });
    }
  };

  return (
    <div className="relative bg-[#1e2a3d] rounded-2xl overflow-hidden code-area" style={{ height }}>
      <div className="gutter" ref={gutterRef}>
        {Array.from({ length: lineCount }, (_, i) => <div key={i}>{i + 1}</div>)}
      </div>
      <pre ref={preRef} aria-hidden="true" className="text-[#e6edf7]"><code>{highlighted}{'\n'}</code></pre>
      <textarea
        ref={taRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        onScroll={syncScroll}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        placeholder="# Kodunu buraya yaz..."
      />
    </div>
  );
}

// ---------------- blok kısayolları ----------------
const CHIPS_R = [
  { label: 'forward()', code: 'forward()\n' },
  { label: 'forward(3)', code: 'forward(3)\n' },
  { label: 'turn_left()', code: 'turn_left()\n' },
  { label: 'turn_right()', code: 'turn_right()\n' },
  { label: 'for i in range(3):', code: 'for i in range(3):\n    ' },
  { label: 'while not wall_ahead():', code: 'while not wall_ahead():\n    ' },
  { label: 'if wall_ahead():', code: 'if wall_ahead():\n    ' },
];
const CHIPS_O = [
  { label: 'print()', code: 'print()\n' },
  { label: 'for i in range(5):', code: 'for i in range(5):\n    ' },
  { label: 'if:', code: 'if True:\n    ' },
  { label: 'def:', code: 'def f():\n    ' },
];

// ---------------- ana bileşen ----------------
interface Props {
  lesson: PyLesson;
  onComplete: (stars: number) => void;
  onClose: () => void;
}

export default function PythonCoding({ lesson, onComplete, onClose }: Props) {
  const { state, set, sound } = useGame();
  const [code, setCode] = useState(() => state.drafts[lesson.id] ?? lesson.starter);
  const [output, setOutput] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [pos, setPos] = useState(lesson.start ? { ...lesson.start } : { x: 0, y: 0, dir: 0 });
  const [trail, setTrail] = useState<{ x: number; y: number }[]>(lesson.start ? [{ x: lesson.start.x, y: lesson.start.y }] : []);
  const [bump, setBump] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // taslağı kaydet
  useEffect(() => {
    set({ drafts: { ...state.drafts, [lesson.id]: code } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  const resetSim = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setRunning(false);
    if (lesson.start) { setPos({ ...lesson.start }); setTrail([{ x: lesson.start.x, y: lesson.start.y }]); }
    setBump(false);
  };

  const animateSteps = (steps: RobotStep[], done: () => void) => {
    if (!lesson.start) { done(); return; }
    let i = 0;
    const newTrail = [{ x: lesson.start.x, y: lesson.start.y }];
    timerRef.current = setInterval(() => {
      const s = steps[i];
      setPos({ x: s.x, y: s.y, dir: s.dir });
      if (s.bump) { setBump(true); sound(sfx.bump); setTimeout(() => setBump(false), 350); }
      else { newTrail.push({ x: s.x, y: s.y }); setTrail([...newTrail]); sound(sfx.step); }
      i++;
      if (i >= steps.length) {
        if (timerRef.current) clearInterval(timerRef.current);
        setRunning(false);
        done();
      }
    }, 300);
  };

  const checkMust = (): string | null => {
    if (!lesson.must) return null;
    for (const m of lesson.must) {
      if (!code.includes(m)) return `Kodunda "${m}" olmalı.`;
    }
    return null;
  };

  const run = () => {
    if (running) return;
    setError(null); setStatus(null); setOutput([]);
    resetSim();
    const levelSpec = lesson.kind === 'R' && lesson.cols && lesson.rows && lesson.start && lesson.goal
      ? { cols: lesson.cols, rows: lesson.rows, walls: lesson.walls ?? [], start: lesson.start, goal: lesson.goal }
      : null;
    const res = runPython(code, levelSpec);
    setOutput(res.output);
    if (res.error) {
      setError(res.error);
      sound(sfx.error);
      return;
    }
    const finish = () => {
      const mustErr = checkMust();
      if (mustErr) { setStatus(mustErr); sound(sfx.error); return; }
      if (lesson.kind === 'R' && lesson.goal) {
        if (res.finalPos.x === lesson.goal.x && res.finalPos.y === lesson.goal.y) {
          const stars = res.bumps === 0 ? 3 : 2;
          setStatus('Bayrağa ulaştın! Harika iş.');
          sound(sfx.win);
          setTimeout(() => onComplete(stars), 700);
        } else {
          setStatus('Bayrağa ulaşamadın. Kodunu gözden geçir!');
          sound(sfx.error);
        }
      } else if (lesson.kind === 'O' && lesson.expected) {
        const got = res.output.map((l) => l.trim());
        const exp = lesson.expected.map((l) => l.trim());
        const ok = got.length === exp.length && got.every((l, i) => l === exp[i]);
        if (ok) {
          setStatus('Çıktı tam istediğin gibi! Tebrikler.');
          sound(sfx.win);
          setTimeout(() => onComplete(3), 700);
        } else {
          setStatus(`Çıktı beklenenle uyuşmuyor. Beklenen:\n${exp.join('\n')}`);
          sound(sfx.error);
        }
      }
    };
    if (lesson.kind === 'R' && res.steps.length > 0) {
      setRunning(true);
      animateSteps(res.steps, finish);
    } else {
      finish();
    }
  };

  const insertChip = (chipCode: string) => {
    sound(sfx.pop);
    setCode((c) => c + chipCode);
  };

  return (
    <div className="flex flex-col h-full">
      {/* başlık */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[#eef2f8]">
        <div className="min-w-0">
          <div className="text-[11px] font-extrabold tracking-wider text-[#7c6cf0] uppercase">
            Python Ders {lesson.no} · Ünite {lesson.unit + 1}: {PY_UNITS[lesson.unit]}
          </div>
          <h2 className="text-lg font-black text-[#22304a] truncate">{lesson.title}</h2>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="chip bg-[#e3f3ff] text-[#3b82c4]">{lesson.concept}</span>
          <button className="icon-btn" onClick={onClose} aria-label="Kapat"><X size={18} /></button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto nice-scroll p-4 grid gap-4 lg:grid-cols-2">
        {/* sol: bilgi + ızgara/konsol */}
        <div className="flex flex-col gap-3">
          <div className="bg-[#fff9ee] border border-[#ffe9a8] rounded-2xl p-3 flex gap-2 items-start">
            <Lightbulb size={18} className="text-[#f2b134] shrink-0 mt-0.5" />
            <div className="text-sm font-bold text-[#7a5b12] whitespace-pre-line">{lesson.tip}</div>
          </div>
          <div className="bg-[#e3f3ff] border border-[#bfe0f7] rounded-2xl p-3">
            <div className="text-xs font-extrabold text-[#3b82c4] uppercase tracking-wider mb-1">Görev</div>
            <p className="text-sm font-bold text-[#22304a]">{lesson.task}</p>
          </div>

          {lesson.kind === 'R' && lesson.cols && lesson.rows && lesson.goal && (
            <div className="bg-[#f4f8ff] rounded-2xl p-3">
              <RobotGrid cols={lesson.cols} rows={lesson.rows} walls={lesson.walls ?? []} goal={lesson.goal} pos={pos} trail={trail} bump={bump} guideColor={state.guideColor} />
            </div>
          )}

          <div className="bg-[#22304a] rounded-2xl overflow-hidden">
            <div className="flex items-center gap-2 px-3 py-2 text-[#a8e6cf] text-xs font-extrabold uppercase tracking-wider">
              <Terminal size={14} /> Konsol
            </div>
            <div className="px-3 pb-3 min-h-[90px] max-h-[180px] overflow-y-auto nice-scroll font-mono text-[13px] text-[#e6edf7] whitespace-pre-line">
              {output.length === 0 && !error && !status && <span className="text-[#5b6b85]">Çıktı burada görünecek...</span>}
              {output.map((l, i) => <div key={i}>{l || ' '}</div>)}
              {error && <div className="text-[#ff8fb1] font-bold">{error}</div>}
              {status && (
                <div className={`font-bold mt-1 flex items-start gap-1.5 ${status.includes('Tebrik') || status.includes('ulaştın') || status.includes('istediğin') ? 'text-[#a8e6cf]' : 'text-[#ffd166]'}`}>
                  {status.includes('Tebrik') || status.includes('ulaştın') || status.includes('istediğin')
                    ? <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                    : <AlertCircle size={15} className="shrink-0 mt-0.5" />}
                  <span className="whitespace-pre-line">{status}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* sağ: editör */}
        <div className="flex flex-col gap-3">
          <div>
            <div className="text-xs font-extrabold text-[#6c7a91] uppercase tracking-wider mb-2">Python Editörü</div>
            <CodeEditor value={code} onChange={setCode} height={300} />
          </div>
          <div>
            <div className="text-xs font-extrabold text-[#6c7a91] uppercase tracking-wider mb-2">Hızlı Bloklar</div>
            <div className="flex flex-wrap gap-2">
              {(lesson.kind === 'R' ? CHIPS_R : CHIPS_O).map((c) => (
                <button key={c.label} className="chip bg-[#f5eaff] text-[#7c4d9e] hover:bg-[#eadcff] transition-colors" onClick={() => insertChip(c.code)}>
                  {c.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button className="btn btn-primary flex-1 min-w-[130px]" onClick={run} disabled={running}>
              <Play size={18} /> Çalıştır
            </button>
            <button className="btn btn-secondary" onClick={() => { setCode(lesson.hint); sound(sfx.pop); }}>
              <Lightbulb size={18} /> İpucu
            </button>
            <button className="btn btn-ghost" onClick={() => { setCode(lesson.starter); setOutput([]); setError(null); setStatus(null); resetSim(); }}>
              <Eraser size={18} /> Başlat
            </button>
            <button className="btn btn-ghost" onClick={resetSim} disabled={running}>
              <RotateCcw size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
