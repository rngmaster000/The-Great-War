import { useMemo, useRef, useState } from 'react';
import { Play, RotateCcw, Trash2, X, Plus, Minus, Flag, Lightbulb, ArrowUp, Undo2, Redo2, Repeat, ChevronsUp } from 'lucide-react';
import type { BlockLesson } from '../data/lessons';
import { useGame, sfx } from '../lib/store';

// ---------------- robot ızgarası (paylaşılan) ----------------
export function RobotIcon({ size = 34, color = '#7c6cf0' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48">
      <rect x="10" y="14" width="28" height="24" rx="7" fill={color} />
      <rect x="14" y="20" width="20" height="12" rx="5" fill="#fff" opacity="0.92" />
      <circle cx="20" cy="26" r="2.6" fill="#22304a" />
      <circle cx="28" cy="26" r="2.6" fill="#22304a" />
      <line x1="24" y1="14" x2="24" y2="7" stroke={color} strokeWidth="3" strokeLinecap="round" />
      <circle cx="24" cy="5" r="3" fill="#ffd166" />
      <rect x="6" y="20" width="5" height="12" rx="2.5" fill={color} />
      <rect x="37" y="20" width="5" height="12" rx="2.5" fill={color} />
    </svg>
  );
}

interface GridProps {
  cols: number; rows: number;
  walls: [number, number][];
  goal: { x: number; y: number };
  pos: { x: number; y: number; dir: number };
  trail: { x: number; y: number }[];
  bump: boolean;
  guideColor?: string;
}

export function RobotGrid({ cols, rows, walls, goal, pos, trail, bump, guideColor = '#7c6cf0' }: GridProps) {
  const wallSet = useMemo(() => new Set(walls.map(([x, y]) => `${x},${y}`)), [walls]);
  const trailSet = useMemo(() => new Set(trail.map((p) => `${p.x},${p.y}`)), [trail]);
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const isWall = wallSet.has(`${x},${y}`);
      const isGoal = goal.x === x && goal.y === y;
      const inTrail = trailSet.has(`${x},${y}`);
      cells.push(
        <div
          key={`${x}-${y}`}
          className="grid-cell aspect-square rounded-[4px] flex items-center justify-center"
          style={{
            background: isWall
              ? 'linear-gradient(145deg,#8a5a3b,#6e4527)'
              : isGoal
                ? 'linear-gradient(145deg,#ffe9a8,#ffd166)'
                : inTrail
                  ? '#d9f2e4'
                  : (x + y) % 2 === 0 ? '#f4f8ff' : '#e8f1fc',
            boxShadow: isWall ? 'inset 0 -3px 0 rgba(0,0,0,.25)' : 'inset 0 0 0 1px rgba(34,48,74,.06)',
          }}
        >
          {isGoal && <Flag size={16} color="#d95527" strokeWidth={2.6} />}
          {!isWall && !isGoal && inTrail && <span className="w-1.5 h-1.5 rounded-full bg-[#3ec9a7]" />}
        </div>
      );
    }
  }
  const rot = [0, 90, 180, 270][pos.dir] ?? 0;
  return (
    <div className="relative w-full">
      <div className="grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {cells}
      </div>
      <div
        className="robot-sprite absolute flex items-center justify-center pointer-events-none"
        style={{
          width: `${100 / cols}%`,
          height: `${100 / rows}%`,
          left: `${(pos.x * 100) / cols}%`,
          top: `${(pos.y * 100) / rows}%`,
          transform: `rotate(${rot}deg)`,
        }}
      >
        <div className={bump ? 'anim-wiggle' : ''}>
          <RobotIcon size={30} color={guideColor} />
        </div>
      </div>
    </div>
  );
}

// ---------------- bloklar ----------------
type BlockType = 'move' | 'left' | 'right' | 'repeat' | 'until';
interface Block { id: number; type: BlockType; count: number; children: Block[] }

const BLOCK_META: Record<BlockType, { label: string; cls: string; icon: React.ReactNode }> = {
  move: { label: 'İleri', cls: 'blk-move', icon: <ArrowUp size={16} /> },
  left: { label: 'Sola Dön', cls: 'blk-left', icon: <Undo2 size={16} /> },
  right: { label: 'Sağa Dön', cls: 'blk-right', icon: <Redo2 size={16} /> },
  repeat: { label: 'Tekrarla', cls: 'blk-repeat', icon: <Repeat size={16} /> },
  until: { label: 'Duvara Kadar', cls: 'blk-until', icon: <ChevronsUp size={16} /> },
};

const TDIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

function countBlocks(blocks: Block[]): number {
  return blocks.reduce((s, b) => s + 1 + (b.type === 'repeat' ? countBlocks(b.children) : 0), 0);
}

function toPython(blocks: Block[], indent = 0): string {
  const pad = '    '.repeat(indent);
  const lines: string[] = [];
  for (const b of blocks) {
    if (b.type === 'move') lines.push(pad + 'forward()');
    else if (b.type === 'left') lines.push(pad + 'turn_left()');
    else if (b.type === 'right') lines.push(pad + 'turn_right()');
    else if (b.type === 'until') { lines.push(pad + 'while not wall_ahead():'); lines.push(pad + '    forward()'); }
    else if (b.type === 'repeat') {
      lines.push(pad + `for i in range(${b.count}):`);
      lines.push(toPython(b.children, indent + 1) || pad + '    pass');
    }
  }
  return lines.join('\n');
}

interface SimStep { x: number; y: number; dir: number; bump?: boolean }

function simulate(lesson: BlockLesson, program: Block[]): SimStep[] {
  const wallSet = new Set(lesson.walls.map(([x, y]) => `${x},${y}`));
  const sim = { ...lesson.start };
  const steps: SimStep[] = [];
  const wallAhead = () => {
    const [dx, dy] = TDIRS[sim.dir];
    const nx = sim.x + dx, ny = sim.y + dy;
    return nx < 0 || ny < 0 || nx >= lesson.cols || ny >= lesson.rows || wallSet.has(`${nx},${ny}`);
  };
  const fwd = () => {
    if (wallAhead()) { steps.push({ x: sim.x, y: sim.y, dir: sim.dir, bump: true }); return; }
    const [dx, dy] = TDIRS[sim.dir];
    sim.x += dx; sim.y += dy;
    steps.push({ x: sim.x, y: sim.y, dir: sim.dir });
  };
  const exec = (blocks: Block[], depth: number) => {
    if (depth > 6 || steps.length > 400) return;
    for (const b of blocks) {
      if (b.type === 'move') fwd();
      else if (b.type === 'left') { sim.dir = (sim.dir + 3) % 4; steps.push({ x: sim.x, y: sim.y, dir: sim.dir }); }
      else if (b.type === 'right') { sim.dir = (sim.dir + 1) % 4; steps.push({ x: sim.x, y: sim.y, dir: sim.dir }); }
      else if (b.type === 'until') { let g = 0; while (!wallAhead() && g++ < 60) fwd(); }
      else if (b.type === 'repeat') { for (let i = 0; i < b.count; i++) exec(b.children, depth + 1); }
    }
  };
  exec(program, 0);
  return steps;
}

// ---------------- ana bileşen ----------------
interface Props {
  lesson: BlockLesson;
  onComplete: (stars: number) => void;
  onClose: () => void;
}

export default function BlockCoding({ lesson, onComplete, onClose }: Props) {
  const { state, sound } = useGame();
  const [program, setProgram] = useState<Block[]>([]);
  const [selectedRepeat, setSelectedRepeat] = useState<number | null>(null);
  const [pos, setPos] = useState({ ...lesson.start });
  const [trail, setTrail] = useState<{ x: number; y: number }[]>([{ x: lesson.start.x, y: lesson.start.y }]);
  const [running, setRunning] = useState(false);
  const [bump, setBump] = useState(false);
  const [status, setStatus] = useState(lesson.log);
  const [showPy, setShowPy] = useState(false);
  const idRef = useRef(1);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const pyCode = useMemo(() => toPython(program), [program]);
  const blockCount = countBlocks(program);

  const addBlock = (type: BlockType) => {
    sound(sfx.pop);
    const nb: Block = { id: idRef.current++, type, count: 3, children: [] };
    if (selectedRepeat !== null) {
      setProgram((p) => p.map((b) => (b.id === selectedRepeat && b.type === 'repeat' ? { ...b, children: [...b.children, nb] } : b)));
    } else {
      setProgram((p) => [...p, nb]);
      if (type === 'repeat') setSelectedRepeat(nb.id);
    }
  };

  const removeBlock = (id: number, parentId: number | null) => {
    sound(sfx.click);
    if (parentId !== null) {
      setProgram((p) => p.map((b) => (b.id === parentId ? { ...b, children: b.children.filter((c) => c.id !== id) } : b)));
    } else {
      setProgram((p) => p.filter((b) => b.id !== id));
      if (selectedRepeat === id) setSelectedRepeat(null);
    }
  };

  const changeCount = (id: number, delta: number) => {
    setProgram((p) => p.map((b) => (b.id === id ? { ...b, count: Math.max(2, Math.min(9, b.count + delta)) } : b)));
  };

  const resetSim = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setRunning(false);
    setPos({ ...lesson.start });
    setTrail([{ x: lesson.start.x, y: lesson.start.y }]);
    setBump(false);
  };

  const run = () => {
    if (running) return;
    if (program.length === 0) { setStatus('Önce blok ekle! Paletten bir blok seç.'); return; }
    resetSim();
    const steps = simulate(lesson, program);
    if (steps.length === 0) { setStatus('Program boş görünüyor.'); return; }
    setRunning(true);
    setStatus('Robot çalışıyor...');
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
        const last = steps[steps.length - 1];
        if (last.x === lesson.goal.x && last.y === lesson.goal.y) {
          const stars = blockCount <= lesson.par ? 3 : blockCount <= lesson.par + 4 ? 2 : 1;
          setStatus(`Bayrağa ulaştın! ${blockCount} blok kullandın (hedef: ${lesson.par}).`);
          sound(sfx.win);
          setTimeout(() => onComplete(stars), 700);
        } else {
          setStatus('Bayrağa ulaşamadın. Blokları düzenleyip tekrar dene!');
          sound(sfx.error);
        }
      }
    }, 320);
  };

  const renderBlock = (b: Block, parentId: number | null, indent: boolean) => {
    const meta = BLOCK_META[b.type];
    const selected = selectedRepeat === b.id;
    return (
      <div key={b.id} className={indent ? 'ml-5 border-l-2 border-dashed border-[#c9d6e8] pl-2' : ''}>
        <div
          className={`blk blk-in-program ${meta.cls} ${selected ? 'ring-4 ring-[#ffd166]' : ''}`}
          onClick={() => { if (b.type === 'repeat') { setSelectedRepeat(selected ? null : b.id); sound(sfx.click); } }}
        >
          {meta.icon}
          <span>{meta.label}</span>
          {b.type === 'repeat' && (
            <span className="flex items-center gap-1 ml-1" onClick={(e) => e.stopPropagation()}>
              <button className="w-5 h-5 rounded bg-white/25 flex items-center justify-center" onClick={() => changeCount(b.id, -1)}><Minus size={12} /></button>
              <b className="w-4 text-center">{b.count}</b>
              <button className="w-5 h-5 rounded bg-white/25 flex items-center justify-center" onClick={() => changeCount(b.id, 1)}><Plus size={12} /></button>
            </span>
          )}
          <button className="ml-auto opacity-80 hover:opacity-100" onClick={(e) => { e.stopPropagation(); removeBlock(b.id, parentId); }}>
            <X size={15} />
          </button>
        </div>
        {b.type === 'repeat' && b.children.map((c) => renderBlock(c, b.id, true))}
        {b.type === 'repeat' && b.children.length === 0 && (
          <div className="ml-5 text-xs text-[#6c7a91] py-1 pl-2">İçine blok eklemek için paletten blok seç.</div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full">
      {/* başlık */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[#eef2f8]">
        <div className="min-w-0">
          <div className="text-[11px] font-extrabold tracking-wider text-[#7c6cf0] uppercase">{lesson.concept}</div>
          <h2 className="text-lg font-black text-[#22304a] truncate">{lesson.title}</h2>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="chip bg-[#fff3d6] text-[#b97e10]">{blockCount} blok · hedef {lesson.par}</span>
          <button className="icon-btn" onClick={onClose} aria-label="Kapat"><X size={18} /></button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto nice-scroll p-4 grid gap-4 lg:grid-cols-2">
        {/* sol: ızgara + ipucu */}
        <div className="flex flex-col gap-3">
          <div className="bg-[#f4f8ff] rounded-2xl p-3">
            <RobotGrid cols={lesson.cols} rows={lesson.rows} walls={lesson.walls} goal={lesson.goal} pos={pos} trail={trail} bump={bump} guideColor={state.guideColor} />
          </div>
          <div className="bg-[#fff9ee] border border-[#ffe9a8] rounded-2xl p-3 flex gap-2 items-start">
            <Lightbulb size={18} className="text-[#f2b134] shrink-0 mt-0.5" />
            <p className="text-sm font-bold text-[#7a5b12]">{lesson.tip}</p>
          </div>
          <div className="bg-[#22304a] text-white rounded-2xl p-3 text-sm font-bold min-h-[44px] flex items-center">
            {status}
          </div>
          <div className="flex gap-2">
            <button className="btn btn-primary flex-1" onClick={run} disabled={running}>
              <Play size={18} /> Çalıştır
            </button>
            <button className="btn btn-secondary" onClick={resetSim} disabled={running}>
              <RotateCcw size={18} /> Sıfırla
            </button>
          </div>
        </div>

        {/* sağ: palet + program */}
        <div className="flex flex-col gap-3">
          <div>
            <div className="text-xs font-extrabold text-[#6c7a91] uppercase tracking-wider mb-2">Blok Paleti</div>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(BLOCK_META) as BlockType[]).map((t) => (
                <button key={t} className={`blk ${BLOCK_META[t].cls}`} onClick={() => addBlock(t)}>
                  {BLOCK_META[t].icon} {BLOCK_META[t].label}
                </button>
              ))}
            </div>
            {selectedRepeat !== null && (
              <div className="mt-2 text-xs font-bold text-[#7c4d9e] bg-[#f5eaff] rounded-lg px-3 py-2">
                "Tekrarla" bloğu seçili — yeni bloklar onun içine eklenecek. Çıkmak için bloğa tekrar tıkla.
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-extrabold text-[#6c7a91] uppercase tracking-wider">Programın</div>
              <button className="mini-btn flex items-center gap-1" onClick={() => { setProgram([]); setSelectedRepeat(null); }}>
                <Trash2 size={13} /> Temizle
              </button>
            </div>
            <div className="bg-[#f4f8ff] rounded-2xl p-3 min-h-[120px] flex flex-col gap-2">
              {program.length === 0 && (
                <div className="text-sm font-bold text-[#6c7a91] text-center py-8">
                  Henüz blok yok.<br />Paletten blok seçerek başla!
                </div>
              )}
              {program.map((b) => renderBlock(b, null, false))}
            </div>
          </div>

          <div>
            <button className="mini-btn w-full" onClick={() => setShowPy(!showPy)}>
              {showPy ? 'Python karşılığını gizle' : 'Python karşılığını göster'}
            </button>
            {showPy && (
              <pre className="mt-2 bg-[#22304a] text-[#a8e6cf] rounded-2xl p-4 text-[13px] font-mono overflow-x-auto nice-scroll">
                {pyCode || '# (program boş)'}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
