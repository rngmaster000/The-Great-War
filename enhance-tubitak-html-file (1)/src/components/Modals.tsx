import { useMemo, useState } from 'react';
import {
  X, Star, CheckCircle2, Coins, Sparkles, Monitor, Ruler, FlaskConical, BookOpen, Music,
  Code2, Terminal, Table2, Globe, ShoppingBag, Hammer, HelpCircle, Settings as SettingsIcon, GraduationCap,
  Volume2, VolumeX, Trash2, Download, ChevronRight, Play, Bot, User, Trophy, ClipboardList,
} from 'lucide-react';
import {
  CLASSES, BLOCK_LESSONS, PY_LESSONS, PY_UNITS, JS_LESSONS, SQL_LESSONS, WEB_LESSONS,
  QUIZ, SHOP, BUILD_SLOTS,
} from '../data/lessons';
import { useGame, sfx } from '../lib/store';
import BlockCoding from './BlockCoding';
import PythonCoding from './PythonCoding';
import TrackCoding from './TrackCoding';
import Activities from './Activities';

export type ModalState =
  | { type: 'none' }
  | { type: 'hub' }
  | { type: 'class'; classId: string }
  | { type: 'lessons'; track: 'python' | 'js' | 'sql' | 'web' }
  | { type: 'block'; lessonId: string }
  | { type: 'python'; lessonId: string }
  | { type: 'track'; track: 'js' | 'sql' | 'web'; lessonId: number }
  | { type: 'activity'; classId: string }
  | { type: 'shop' }
  | { type: 'build'; classId: string }
  | { type: 'customize' }
  | { type: 'help' }
  | { type: 'settings' }
  | { type: 'teacher' }
  | { type: 'quiz' }
  | { type: 'success'; title: string; stars: number; xp: number; coins: number; isNew: boolean };

const CLASS_ICONS: Record<string, React.ReactNode> = {
  Monitor: <Monitor size={22} />, Ruler: <Ruler size={22} />, FlaskConical: <FlaskConical size={22} />,
  BookOpen: <BookOpen size={22} />, Music: <Music size={22} />,
};

const BOARD_MSGS: Record<string, string> = {
  bilisim: 'Blok kodlama dersleri ve Python, JavaScript, SQL, Web atölyeleri burada! Robotunu bayrağa ulaştır, kodlarını yaz!',
  matematik: 'Sayılarla oynamaya hazır mısın? Blok derslerini bitir, sonra Sayı Avı etkinliğine katıl!',
  fen: 'Deney zamanı! Blok derslerini tamamla, Gözlemci etkinliğinde bilimini konuştur!',
  turkce: 'Kelime avına çıkıyoruz! Blok derslerini bitir, Kelime Avı seni bekliyor!',
  muzik: 'Ritmi yakala! Blok derslerini bitir, Ritim Hafızası oyununda kendini dene!',
};

function Stars({ n, size = 16 }: { n: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5">
      {[1, 2, 3].map((i) => (
        <Star key={i} size={size} className={i <= n ? 'text-[#ffd166] fill-[#ffd166]' : 'text-[#d5dfec]'} />
      ))}
    </span>
  );
}

function Shell({ title, sub, onClose, children, wide }: {
  title: React.ReactNode; sub?: string; onClose: () => void; children: React.ReactNode; wide?: boolean;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`modal-card ${wide ? 'max-w-5xl h-[92vh]' : 'max-w-lg'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-5 py-4 border-b border-[#eef2f8]">
          <div className="min-w-0">
            <h2 className="text-lg font-black text-[#22304a] truncate">{title}</h2>
            {sub && <p className="text-xs font-bold text-[#6c7a91]">{sub}</p>}
          </div>
          <button className="icon-btn ml-auto shrink-0" onClick={onClose} aria-label="Kapat"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto nice-scroll">{children}</div>
      </div>
    </div>
  );
}

// ---------------- sınıf menüsü ----------------
function ClassMenu({ classId, open, close }: { classId: string; open: (m: ModalState) => void; close: () => void }) {
  const { state } = useGame();
  const cls = CLASSES.find((c) => c.id === classId)!;
  const lessons = BLOCK_LESSONS.filter((l) => l.classId === classId);
  const pyDone = PY_LESSONS.filter((l) => state.completed.includes(l.id)).length;
  const jsDone = JS_LESSONS.filter((l) => state.completed.includes('js' + l.id)).length;
  const sqlDone = SQL_LESSONS.filter((l) => state.completed.includes('sql' + l.id)).length;
  const webDone = WEB_LESSONS.filter((l) => state.completed.includes('web' + l.id)).length;

  return (
    <Shell title={<span className="flex items-center gap-2"><span style={{ color: cls.roof }}>{CLASS_ICONS[cls.icon]}</span>{cls.name}</span>} onClose={close}>
      <div className="p-5 flex flex-col gap-4">
        <div className="bg-[#f4f8ff] rounded-2xl p-4 flex gap-3 items-start">
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" style={{ background: state.guideColor }}>
            <Bot size={24} color="#fff" />
          </div>
          <div>
            <div className="text-xs font-extrabold text-[#6c7a91] uppercase tracking-wider">{state.guideName} diyor ki:</div>
            <p className="text-sm font-bold text-[#22304a] mt-0.5">Hoş geldin {state.name}! {BOARD_MSGS[classId]}</p>
          </div>
        </div>

        <div>
          <div className="text-xs font-extrabold text-[#6c7a91] uppercase tracking-wider mb-2">Blok Kodlama Dersleri</div>
          <div className="flex flex-col gap-2">
            {lessons.map((l) => {
              const done = state.completed.includes(l.id);
              return (
                <button key={l.id} onClick={() => open({ type: 'block', lessonId: l.id })}
                  className="lesson-row flex items-center gap-3 bg-white border-2 border-[#eef2f8] hover:border-[#7c6cf0] rounded-2xl px-4 py-3 text-left">
                  <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${done ? 'bg-[#e4fbf3] text-[#24a98a]' : 'bg-[#f4f8ff] text-[#5aa9e6]'}`}>
                    {done ? <CheckCircle2 size={20} /> : <Play size={18} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-extrabold text-[#22304a]">{l.title}</span>
                    <span className="block text-xs font-bold text-[#6c7a91]">{l.concept}</span>
                  </span>
                  <span className="ml-auto shrink-0"><Stars n={state.stars[l.id] ?? 0} /></span>
                  <ChevronRight size={18} className="text-[#c9d6e8] shrink-0" />
                </button>
              );
            })}
          </div>
        </div>

        {classId === 'bilisim' ? (
          <div>
            <div className="text-xs font-extrabold text-[#6c7a91] uppercase tracking-wider mb-2">Kod Atölyeleri</div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { track: 'python' as const, name: 'Python', icon: <Code2 size={20} />, color: '#7c6cf0', prog: `${pyDone}/${PY_LESSONS.length}` },
                { track: 'js' as const, name: 'JavaScript', icon: <Terminal size={20} />, color: '#f2b134', prog: `${jsDone}/${JS_LESSONS.length}` },
                { track: 'sql' as const, name: 'SQL', icon: <Table2 size={20} />, color: '#5aa9e6', prog: `${sqlDone}/${SQL_LESSONS.length}` },
                { track: 'web' as const, name: 'Web (HTML)', icon: <Globe size={20} />, color: '#3ec9a7', prog: `${webDone}/${WEB_LESSONS.length}` },
              ].map((t) => (
                <button key={t.track} onClick={() => open({ type: 'lessons', track: t.track })}
                  className="card-hover flex items-center gap-3 rounded-2xl px-4 py-3 text-left text-white" style={{ background: t.color }}>
                  {t.icon}
                  <span className="min-w-0">
                    <span className="block font-extrabold">{t.name}</span>
                    <span className="block text-xs font-bold opacity-85">{t.prog} ders</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div>
            <div className="text-xs font-extrabold text-[#6c7a91] uppercase tracking-wider mb-2">Sınıf Etkinliği</div>
            <button onClick={() => open({ type: 'activity', classId })}
              className="lesson-row w-full flex items-center gap-3 bg-white border-2 border-[#eef2f8] hover:border-[#7c6cf0] rounded-2xl px-4 py-3 text-left">
              <span className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#fff3d6] text-[#f2b134] shrink-0"><Sparkles size={20} /></span>
              <span className="min-w-0">
                <span className="block font-extrabold text-[#22304a]">{classId === 'matematik' ? 'Sayı Avı' : classId === 'fen' ? 'Gözlemci' : classId === 'turkce' ? 'Kelime Avı' : 'Ritim Hafızası'}</span>
                <span className="block text-xs font-bold text-[#6c7a91]">Yıldız kazan, XP topla!</span>
              </span>
              <span className="ml-auto shrink-0"><Stars n={state.acts[classId] ?? 0} /></span>
              <ChevronRight size={18} className="text-[#c9d6e8] shrink-0" />
            </button>
          </div>
        )}
      </div>
    </Shell>
  );
}

// ---------------- ders haritası ----------------
function LessonMap({ track, open, close }: { track: 'python' | 'js' | 'sql' | 'web'; open: (m: ModalState) => void; close: () => void }) {
  const { state } = useGame();
  if (track === 'python') {
    return (
      <Shell title="Python Dersleri" sub={`${PY_LESSONS.length} ders · ${PY_UNITS.length} ünite`} onClose={close}>
        <div className="p-5 flex flex-col gap-5">
          {PY_UNITS.map((unit, ui) => {
            const ls = PY_LESSONS.filter((l) => l.unit === ui);
            if (!ls.length) return null;
            return (
              <div key={ui}>
                <div className="flex items-center gap-2 mb-2">
                  <span className="chip bg-[#f5eaff] text-[#7c4d9e]">Ünite {ui + 1}</span>
                  <span className="font-extrabold text-[#22304a]">{unit}</span>
                </div>
                <div className="flex flex-col gap-1.5">
                  {ls.map((l) => {
                    const done = state.completed.includes(l.id);
                    return (
                      <button key={l.id} onClick={() => open({ type: 'python', lessonId: l.id })}
                        className="lesson-row flex items-center gap-3 bg-white border-2 border-[#eef2f8] hover:border-[#7c6cf0] rounded-xl px-3 py-2.5 text-left">
                        <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-black shrink-0 ${done ? 'bg-[#e4fbf3] text-[#24a98a]' : 'bg-[#f4f8ff] text-[#5aa9e6]'}`}>
                          {done ? <CheckCircle2 size={17} /> : l.no}
                        </span>
                        <span className="min-w-0">
                          <span className="block font-extrabold text-[#22304a] text-sm">{l.title}</span>
                          <span className="block text-[11px] font-bold text-[#6c7a91]">{l.concept} · {l.kind === 'R' ? 'Robot' : 'Konsol'}</span>
                        </span>
                        <span className="ml-auto shrink-0"><Stars n={state.stars[l.id] ?? 0} size={13} /></span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </Shell>
    );
  }
  const lists = { js: JS_LESSONS, sql: SQL_LESSONS, web: WEB_LESSONS } as const;
  const names = { js: 'JavaScript Dersleri', sql: 'SQL Dersleri', web: 'Web (HTML) Dersleri' } as const;
  const list = lists[track];
  return (
    <Shell title={names[track]} sub={`${list.length} ders`} onClose={close}>
      <div className="p-5 flex flex-col gap-2">
        {list.map((l) => {
          const done = state.completed.includes(track + l.id);
          return (
            <button key={l.id} onClick={() => open({ type: 'track', track, lessonId: l.id })}
              className="lesson-row flex items-center gap-3 bg-white border-2 border-[#eef2f8] hover:border-[#7c6cf0] rounded-xl px-3 py-2.5 text-left">
              <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-black shrink-0 ${done ? 'bg-[#e4fbf3] text-[#24a98a]' : 'bg-[#f4f8ff] text-[#5aa9e6]'}`}>
                {done ? <CheckCircle2 size={17} /> : l.id}
              </span>
              <span className="min-w-0">
                <span className="block font-extrabold text-[#22304a] text-sm">{l.title}</span>
                <span className="block text-[11px] font-bold text-[#6c7a91]">{l.concept}</span>
              </span>
              <span className="ml-auto shrink-0"><Stars n={state.stars[track + l.id] ?? 0} size={13} /></span>
            </button>
          );
        })}
      </div>
    </Shell>
  );
}

// ---------------- market ----------------
function Shop({ close }: { close: () => void }) {
  const { state, buyBlock, sound, toast } = useGame();
  return (
    <Shell title={<span className="flex items-center gap-2"><ShoppingBag size={20} className="text-[#ff7a45]" /> İnşaat Market</span>}
      sub="Derslerden kazandığın parayla blok al, okulunu inşa et!" onClose={close}>
      <div className="p-5 flex flex-col gap-3">
        <div className="flex items-center gap-2 bg-[#fff3d6] rounded-2xl px-4 py-3">
          <Coins size={20} className="text-[#f2b134]" />
          <span className="font-black text-[#22304a]">{state.coins} para</span>
          <span className="text-xs font-bold text-[#6c7a91] ml-auto">Envanterinde: {Object.values(state.blocks).reduce((a, b) => a + b, 0)} blok</span>
        </div>
        {SHOP.map((item) => (
          <div key={item.id} className="flex items-center gap-3 bg-white border-2 border-[#eef2f8] rounded-2xl px-4 py-3">
            <span className="w-10 h-10 rounded-xl shrink-0" style={{ background: item.color }} />
            <span className="min-w-0">
              <span className="block font-extrabold text-[#22304a]">{item.name} <span className="text-xs text-[#6c7a91]">×{state.blocks[item.id] ?? 0}</span></span>
              <span className="block text-xs font-bold text-[#6c7a91]">{item.desc}</span>
            </span>
            <button
              className="btn btn-primary ml-auto !py-2 !px-4 !text-sm"
              disabled={state.coins < item.price}
              onClick={() => {
                if (buyBlock(item.id, item.price)) { sound(sfx.coin); toast(`${item.name} alındı!`); }
                else { sound(sfx.error); toast('Paran yetmiyor! Ders bitirerek kazan.'); }
              }}
            >
              <Coins size={15} /> {item.price}
            </button>
          </div>
        ))}
      </div>
    </Shell>
  );
}

// ---------------- inşaat ----------------
function Build({ classId, close }: { classId: string; close: () => void }) {
  const { state, set, placeBlock, sound, toast } = useGame();
  const cls = CLASSES.find((c) => c.id === classId)!;
  const placedMap = state.placed[classId] ?? {};
  const total = BUILD_SLOTS.length;
  const doneCount = Object.keys(placedMap).length;

  const groups = useMemo(() => {
    const g: Record<string, number[]> = {};
    BUILD_SLOTS.forEach((s, i) => { (g[s.type] ??= []).push(i); });
    return g;
  }, []);

  const place = (idx: number) => {
    const type = BUILD_SLOTS[idx].type;
    if (placedMap[idx]) return;
    if ((state.blocks[type] ?? 0) <= 0) {
      sound(sfx.error);
      toast('Bu blok envanterinde yok. Marketten al!');
      return;
    }
    if (placeBlock(classId, idx, type)) {
      sound(sfx.pop);
      const newPlaced = { ...placedMap, [idx]: type };
      if (Object.keys(newPlaced).length >= total) {
        sound(sfx.build);
        set({ built: [...state.built, classId], placed: { ...state.placed, [classId]: newPlaced } });
        toast(`${cls.name} inşa edildi!`);
        setTimeout(close, 900);
      }
    }
  };

  const placeAll = () => {
    let placed = { ...placedMap };
    let blocks = { ...state.blocks };
    let changed = false;
    BUILD_SLOTS.forEach((s, i) => {
      if (!placed[i] && (blocks[s.type] ?? 0) > 0) {
        placed[i] = s.type;
        blocks[s.type] -= 1;
        changed = true;
      }
    });
    if (!changed) { sound(sfx.error); toast('Yerleştirilecek blok yok. Marketten al!'); return; }
    sound(sfx.build);
    const isDone = Object.keys(placed).length >= total;
    set({ placed: { ...state.placed, [classId]: placed }, blocks, built: isDone ? [...state.built, classId] : state.built });
    if (isDone) { toast(`${cls.name} inşa edildi!`); setTimeout(close, 900); }
    else toast('Bloklar yerleştirildi!');
  };

  const typeName: Record<string, string> = { tugla: 'Tuğla', cam: 'Cam', kapi: 'Kapı', kiremit: 'Kiremit' };
  const typeColor: Record<string, string> = { tugla: '#ff9a62', cam: '#7fd4ff', kapi: '#b07a4a', kiremit: '#ff6b6b' };

  return (
    <Shell title={<span className="flex items-center gap-2"><Hammer size={20} className="text-[#ef6b38]" /> {cls.name} İnşaatı</span>}
      sub="Bloklara tıklayarak yerleştir. Hepsini bitirince okul açılır!" onClose={close}>
      <div className="p-5 flex flex-col gap-4">
        <div>
          <div className="flex justify-between text-xs font-extrabold text-[#6c7a91] mb-1.5">
            <span>İlerleme</span><span>{doneCount} / {total}</span>
          </div>
          <div className="xp-bar"><div className="xp-fill" style={{ width: `${(doneCount / total) * 100}%` }} /></div>
        </div>
        {Object.entries(groups).map(([type, idxs]) => {
          const filled = idxs.filter((i) => placedMap[i]).length;
          return (
            <div key={type}>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-4 h-4 rounded" style={{ background: typeColor[type] }} />
                <span className="font-extrabold text-[#22304a] text-sm">{typeName[type]}</span>
                <span className="text-xs font-bold text-[#6c7a91]">{filled}/{idxs.length} · envanter: {state.blocks[type] ?? 0}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {idxs.map((i) => (
                  <button
                    key={i}
                    onClick={() => place(i)}
                    className="slot-cell w-9 h-9 rounded-lg border-2 flex items-center justify-center"
                    style={{
                      background: placedMap[i] ? typeColor[type] : '#f4f8ff',
                      borderColor: placedMap[i] ? typeColor[type] : '#d5dfec',
                      opacity: placedMap[i] ? 1 : 0.7,
                    }}
                    title={typeName[type]}
                  >
                    {placedMap[i] && <CheckCircle2 size={16} color="#fff" />}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
        <button className="btn btn-primary w-full" onClick={placeAll}>
          <Hammer size={18} /> Otomatik İnşa Et
        </button>
        <button className="btn btn-secondary w-full" onClick={() => { close(); }}>
          <ShoppingBag size={18} /> Marketten Blok Al
        </button>
      </div>
    </Shell>
  );
}

// ---------------- özelleştirme ----------------
const SWATCHES = ['#ff8a5c', '#ffd166', '#3ec9a7', '#5aa9e6', '#7c6cf0', '#ff8fb1', '#4a6fa5', '#5b3a29', '#f3c39a', '#8a5a3b', '#22304a', '#ffffff'];

function Customize({ close }: { close: () => void }) {
  const { state, set, sound } = useGame();
  const row = (label: string, key: 'shirt' | 'pants' | 'hair' | 'skin' | 'guideColor') => (
    <div>
      <div className="text-xs font-extrabold text-[#6c7a91] uppercase tracking-wider mb-2">{label}</div>
      <div className="flex flex-wrap gap-2">
        {SWATCHES.map((c) => (
          <button key={c} className={`swatch ${state[key] === c ? 'on' : ''}`} style={{ background: c }}
            onClick={() => { set({ [key]: c } as Partial<typeof state>); sound(sfx.pop); }} aria-label={c} />
        ))}
      </div>
    </div>
  );
  return (
    <Shell title={<span className="flex items-center gap-2"><User size={20} className="text-[#7c6cf0]" /> Karakterini Tasarla</span>} onClose={close}>
      <div className="p-5 flex flex-col gap-4">
        <div className="flex gap-3">
          <div className="flex-1">
            <div className="text-xs font-extrabold text-[#6c7a91] uppercase tracking-wider mb-1.5">Adın</div>
            <input value={state.name} onChange={(e) => set({ name: e.target.value.slice(0, 14) })}
              className="w-full border-2 border-[#e3eaf4] rounded-xl px-3 py-2.5 font-extrabold text-[#22304a] outline-none focus:border-[#7c6cf0]" />
          </div>
          <div className="flex-1">
            <div className="text-xs font-extrabold text-[#6c7a91] uppercase tracking-wider mb-1.5">Rehberin Adı</div>
            <input value={state.guideName} onChange={(e) => set({ guideName: e.target.value.slice(0, 14) })}
              className="w-full border-2 border-[#e3eaf4] rounded-xl px-3 py-2.5 font-extrabold text-[#22304a] outline-none focus:border-[#7c6cf0]" />
          </div>
        </div>
        {row('Tişört Rengi', 'shirt')}
        {row('Pantolon Rengi', 'pants')}
        {row('Saç Rengi', 'hair')}
        {row('Ten Rengi', 'skin')}
        {row('Rehber Robot Rengi', 'guideColor')}
        <button className="btn btn-primary w-full" onClick={close}>Kaydet ve Oyna</button>
      </div>
    </Shell>
  );
}

// ---------------- yardım ----------------
function Help({ close }: { close: () => void }) {
  const rows: [string, string][] = [
    ['Yürü', 'WASD veya ok tuşları'],
    ['Zıpla', 'Boşluk tuşu — bankların üzerinden atlayabilirsin'],
    ['Kamerayı Çevir', 'Fareyi basılı tutup sürükle'],
    ['Yakınlaştır', 'Fare tekerleği'],
    ['Etkileşim', 'E tuşu — okula veya inşaata yaklaşınca'],
    ['Dokunmatik', 'Sol alttaki joystick + zıplama düğmesi'],
  ];
  return (
    <Shell title={<span className="flex items-center gap-2"><HelpCircle size={20} className="text-[#5aa9e6]" /> Nasıl Oynanır?</span>} onClose={close}>
      <div className="p-5 flex flex-col gap-2">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center gap-3 bg-[#f4f8ff] rounded-xl px-4 py-3">
            <span className="font-black text-[#22304a] w-32 shrink-0">{k}</span>
            <span className="text-sm font-bold text-[#6c7a91]">{v}</span>
          </div>
        ))}
        <div className="bg-[#fff9ee] border border-[#ffe9a8] rounded-xl px-4 py-3 text-sm font-bold text-[#7a5b12]">
          Hedefin: kuzeydeki okullara git, dersleri bitir, XP ve para kazan, marketten blok al ve okullarını inşa et!
        </div>
      </div>
    </Shell>
  );
}

// ---------------- ayarlar ----------------
function SettingsModal({ close, open }: { close: () => void; open: (m: ModalState) => void }) {
  const { state, set, resetGame, sound, toast } = useGame();
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <Shell title={<span className="flex items-center gap-2"><SettingsIcon size={20} className="text-[#6c7a91]" /> Ayarlar</span>} onClose={close}>
      <div className="p-5 flex flex-col gap-3">
        <button className="flex items-center gap-3 bg-[#f4f8ff] rounded-xl px-4 py-3 text-left" onClick={() => { set({ muted: !state.muted }); sound(sfx.click); }}>
          {state.muted ? <VolumeX size={20} className="text-[#6c7a91]" /> : <Volume2 size={20} className="text-[#3ec9a7]" />}
          <span className="font-extrabold text-[#22304a]">Ses: {state.muted ? 'Kapalı' : 'Açık'}</span>
        </button>
        <button className="flex items-center gap-3 bg-[#f4f8ff] rounded-xl px-4 py-3 text-left" onClick={() => open({ type: 'teacher' })}>
          <GraduationCap size={20} className="text-[#7c6cf0]" />
          <span className="font-extrabold text-[#22304a]">Öğretmen Paneli</span>
        </button>
        {!confirmReset ? (
          <button className="flex items-center gap-3 bg-[#ffe9ee] rounded-xl px-4 py-3 text-left" onClick={() => setConfirmReset(true)}>
            <Trash2 size={20} className="text-[#c2185b]" />
            <span className="font-extrabold text-[#c2185b]">Oyunu Sıfırla</span>
          </button>
        ) : (
          <div className="bg-[#ffe9ee] rounded-xl px-4 py-3 flex items-center gap-3">
            <span className="font-extrabold text-[#c2185b] text-sm flex-1">Tüm ilerleme silinecek. Emin misin?</span>
            <button className="btn btn-primary !py-1.5 !px-3 !text-sm" onClick={() => { resetGame(); setConfirmReset(false); toast('Oyun sıfırlandı.'); close(); }}>Evet</button>
            <button className="btn btn-ghost !py-1.5 !px-3 !text-sm" onClick={() => setConfirmReset(false)}>Vazgeç</button>
          </div>
        )}
      </div>
    </Shell>
  );
}

// ---------------- öğretmen paneli ----------------
function Teacher({ close }: { close: () => void }) {
  const { state, level } = useGame();
  const [pin, setPin] = useState('');
  const [ok, setOk] = useState(false);
  const totalStars = Object.values(state.stars).reduce((a, b) => a + b, 0);
  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'kod-mahallesi-ilerleme.json'; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <Shell title={<span className="flex items-center gap-2"><GraduationCap size={20} className="text-[#7c6cf0]" /> Öğretmen Paneli</span>} onClose={close}>
      <div className="p-5 flex flex-col gap-4">
        {!ok ? (
          <>
            <p className="text-sm font-bold text-[#6c7a91]">Devam etmek için öğretmen PIN'i gir (1234).</p>
            <input type="password" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="PIN"
              className="border-2 border-[#e3eaf4] rounded-xl px-3 py-2.5 font-extrabold text-[#22304a] outline-none focus:border-[#7c6cf0]" />
            <button className="btn btn-primary" onClick={() => setOk(pin === '1234')}>Giriş Yap</button>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2">
              {[
                ['Öğrenci', state.name],
                ['Seviye', String(level)],
                ['XP', String(state.xp)],
                ['Bitirilen ders', `${state.completed.length}`],
                ['Toplam yıldız', String(totalStars)],
                ['İnşa edilen okul', `${state.built.length}/5`],
                ['Para', String(state.coins)],
                ['Rehber', state.guideName],
              ].map(([k, v]) => (
                <div key={k} className="bg-[#f4f8ff] rounded-xl px-3 py-2.5">
                  <div className="text-[11px] font-extrabold text-[#6c7a91] uppercase tracking-wider">{k}</div>
                  <div className="font-black text-[#22304a]">{v}</div>
                </div>
              ))}
            </div>
            <button className="btn btn-secondary" onClick={exportJson}><Download size={18} /> İlerlemeyi Dışa Aktar (JSON)</button>
          </>
        )}
      </div>
    </Shell>
  );
}

// ---------------- mini değerlendirme ----------------
function Quiz({ close }: { close: () => void }) {
  const { state, set, addXp, addCoins, sound } = useGame();
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [done, setDone] = useState(false);

  if (state.quizDone) {
    return (
      <Shell title="Mini Değerlendirme" onClose={close}>
        <div className="p-8 text-center">
          <Trophy size={44} className="mx-auto text-[#ffd166]" />
          <p className="mt-3 font-black text-[#22304a] text-lg">Değerlendirmeyi tamamladın!</p>
          <p className="text-sm font-bold text-[#6c7a91] mt-1">Tekrar denemek için oyunu sıfırlaman gerekir.</p>
        </div>
      </Shell>
    );
  }

  const pick = (idx: number) => {
    if (picked !== null) return;
    setPicked(idx);
    const ok = idx === QUIZ[i].a;
    if (ok) { setScore((s) => s + 1); sound(sfx.coin); } else sound(sfx.error);
    setTimeout(() => {
      if (i + 1 >= QUIZ.length) {
        setDone(true);
        const finalScore = score + (ok ? 1 : 0);
        const xp = finalScore * 6;
        const coins = finalScore * 4;
        addXp(xp); addCoins(coins);
        set({ quizDone: true });
        sound(sfx.win);
      } else { setI(i + 1); setPicked(null); }
    }, 850);
  };

  if (done) {
    return (
      <Shell title="Mini Değerlendirme" onClose={close}>
        <div className="p-8 text-center">
          <Trophy size={44} className="mx-auto text-[#ffd166] anim-bouncein" />
          <p className="mt-3 font-black text-[#22304a] text-lg">{score} / {QUIZ.length} doğru!</p>
          <p className="text-sm font-bold text-[#6c7a91] mt-1">+{score * 6} XP ve +{score * 4} para kazandın.</p>
          <button className="btn btn-primary mt-4" onClick={close}>Mahalleye Dön</button>
        </div>
      </Shell>
    );
  }

  const q = QUIZ[i];
  return (
    <Shell title={<span className="flex items-center gap-2"><ClipboardList size={20} className="text-[#5aa9e6]" /> Mini Değerlendirme</span>}
      sub={`Soru ${i + 1} / ${QUIZ.length}`} onClose={close}>
      <div className="p-5 flex flex-col gap-4">
        <div className="bg-[#f4f8ff] rounded-2xl p-5 text-center">
          <p className="text-lg font-black text-[#22304a]">{q.q}</p>
        </div>
        <div className="flex flex-col gap-2">
          {q.opts.map((o, idx) => {
            const isPicked = picked === idx;
            const isRight = idx === q.a;
            let cls = 'bg-white border-[#e3eaf4] text-[#22304a] hover:border-[#7c6cf0]';
            if (picked !== null) {
              if (isRight) cls = 'bg-[#e4fbf3] border-[#3ec9a7] text-[#157a5e]';
              else if (isPicked) cls = 'bg-[#ffe9ee] border-[#ff8fb1] text-[#c2185b]';
              else cls = 'bg-white border-[#e3eaf4] text-[#6c7a91]';
            }
            return (
              <button key={idx} onClick={() => pick(idx)} className={`border-2 rounded-2xl px-4 py-3 font-extrabold text-left flex items-center gap-2 transition-all ${cls}`}>
                {picked !== null && isRight && <CheckCircle2 size={18} />}
                {picked !== null && isPicked && !isRight && <XCircleIcon />}
                {o}
              </button>
            );
          })}
        </div>
      </div>
    </Shell>
  );
}

function XCircleIcon() {
  return <span className="w-[18px] h-[18px] rounded-full bg-[#ff8fb1] inline-block shrink-0" />;
}

// ---------------- başarı ----------------
function Success({ modal, close }: { modal: Extract<ModalState, { type: 'success' }>; close: () => void }) {
  return (
    <div className="modal-backdrop" onClick={close}>
      <div className="modal-card max-w-sm !overflow-visible" onClick={(e) => e.stopPropagation()}>
        <div className="p-8 text-center flex flex-col items-center">
          <div className="flex gap-2 mb-4">
            {[1, 2, 3].map((s, i) => (
              <Star key={s} size={44}
                className={`anim-bouncein ${s <= modal.stars ? 'text-[#ffd166] fill-[#ffd166]' : 'text-[#e3eaf4]'}`}
                style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
          <h2 className="text-2xl font-black text-[#22304a]">Tebrikler!</h2>
          <p className="text-sm font-bold text-[#6c7a91] mt-1">{modal.title} tamamlandı.</p>
          <div className="flex gap-2 mt-4">
            {modal.isNew && <span className="chip bg-[#e4fbf3] text-[#24a98a]">+{modal.xp} XP</span>}
            {modal.isNew && <span className="chip bg-[#fff3d6] text-[#b97e10]">+{modal.coins} para</span>}
            {!modal.isNew && <span className="chip bg-[#f4f8ff] text-[#6c7a91]">Tekrar tamamladın</span>}
          </div>
          <button className="btn btn-primary mt-6 w-full" onClick={close}>Mahalleye Dön</button>
        </div>
      </div>
    </div>
  );
}

// ---------------- ders merkezi ----------------
function Hub({ open, close }: { open: (m: ModalState) => void; close: () => void }) {
  const { state } = useGame();
  const pyDone = PY_LESSONS.filter((l) => state.completed.includes(l.id)).length;
  const jsDone = JS_LESSONS.filter((l) => state.completed.includes('js' + l.id)).length;
  const sqlDone = SQL_LESSONS.filter((l) => state.completed.includes('sql' + l.id)).length;
  const webDone = WEB_LESSONS.filter((l) => state.completed.includes('web' + l.id)).length;
  const blockDone = BLOCK_LESSONS.filter((l) => state.completed.includes(l.id)).length;
  return (
    <Shell title={<span className="flex items-center gap-2"><BookOpen size={20} className="text-[#7c6cf0]" /> Ders Merkezi</span>}
      sub="Tüm dersler burada! Bitir, XP ve para kazan." onClose={close}>
      <div className="p-5 flex flex-col gap-5">
        <div>
          <div className="text-xs font-extrabold text-[#6c7a91] uppercase tracking-wider mb-2">Blok Kodlama · {blockDone}/{BLOCK_LESSONS.length}</div>
          <div className="flex flex-col gap-3">
            {CLASSES.map((cls) => (
              <div key={cls.id}>
                <div className="flex items-center gap-2 mb-1.5">
                  <span style={{ color: cls.roof }}>{CLASS_ICONS[cls.icon]}</span>
                  <span className="font-extrabold text-[#22304a] text-sm">{cls.name}</span>
                </div>
                <div className="flex flex-col gap-1.5">
                  {BLOCK_LESSONS.filter((l) => l.classId === cls.id).map((l) => {
                    const done = state.completed.includes(l.id);
                    return (
                      <button key={l.id} onClick={() => open({ type: 'block', lessonId: l.id })}
                        className="lesson-row flex items-center gap-3 bg-white border-2 border-[#eef2f8] hover:border-[#7c6cf0] rounded-xl px-3 py-2.5 text-left">
                        <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${done ? 'bg-[#e4fbf3] text-[#24a98a]' : 'bg-[#f4f8ff] text-[#5aa9e6]'}`}>
                          {done ? <CheckCircle2 size={17} /> : <Play size={16} />}
                        </span>
                        <span className="min-w-0">
                          <span className="block font-extrabold text-[#22304a] text-sm">{l.title}</span>
                          <span className="block text-[11px] font-bold text-[#6c7a91]">{l.concept}</span>
                        </span>
                        <span className="ml-auto shrink-0"><Stars n={state.stars[l.id] ?? 0} size={13} /></span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="text-xs font-extrabold text-[#6c7a91] uppercase tracking-wider mb-2">Kod Atölyeleri</div>
          <div className="grid grid-cols-2 gap-2">
            {[
              { track: 'python' as const, name: 'Python', icon: <Code2 size={20} />, color: '#7c6cf0', prog: `${pyDone}/${PY_LESSONS.length} ders` },
              { track: 'js' as const, name: 'JavaScript', icon: <Terminal size={20} />, color: '#f2b134', prog: `${jsDone}/${JS_LESSONS.length} ders` },
              { track: 'sql' as const, name: 'SQL', icon: <Table2 size={20} />, color: '#5aa9e6', prog: `${sqlDone}/${SQL_LESSONS.length} ders` },
              { track: 'web' as const, name: 'Web (HTML)', icon: <Globe size={20} />, color: '#3ec9a7', prog: `${webDone}/${WEB_LESSONS.length} ders` },
            ].map((t) => (
              <button key={t.track} onClick={() => open({ type: 'lessons', track: t.track })}
                className="card-hover flex items-center gap-3 rounded-2xl px-4 py-3 text-left text-white" style={{ background: t.color }}>
                {t.icon}
                <span className="min-w-0">
                  <span className="block font-extrabold">{t.name}</span>
                  <span className="block text-xs font-bold opacity-85">{t.prog}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
        <button onClick={() => open({ type: 'quiz' })}
          className="lesson-row flex items-center gap-3 bg-white border-2 border-[#eef2f8] hover:border-[#5aa9e6] rounded-2xl px-4 py-3 text-left">
          <span className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#e3f3ff] text-[#5aa9e6] shrink-0"><ClipboardList size={20} /></span>
          <span className="min-w-0">
            <span className="block font-extrabold text-[#22304a]">Mini Değerlendirme</span>
            <span className="block text-xs font-bold text-[#6c7a91]">{state.quizDone ? 'Tamamlandı' : '6 soru · XP ve para kazan'}</span>
          </span>
          {state.quizDone && <CheckCircle2 size={20} className="text-[#24a98a] ml-auto shrink-0" />}
        </button>
      </div>
    </Shell>
  );
}

// ---------------- kök ----------------
interface RootProps {
  modal: ModalState;
  open: (m: ModalState) => void;
  close: () => void;
  onLessonComplete: (lessonId: string, title: string, stars: number) => void;
  onActivityComplete: (classId: string, stars: number) => void;
}

export default function ModalRoot({ modal, open, close, onLessonComplete, onActivityComplete }: RootProps) {
  const { state } = useGame();
  switch (modal.type) {
    case 'none': return null;
    case 'hub': return <Hub open={open} close={close} />;
    case 'class': return <ClassMenu classId={modal.classId} open={open} close={close} />;
    case 'lessons': return <LessonMap track={modal.track} open={open} close={close} />;
    case 'shop': return <Shop close={close} />;
    case 'build': return <Build classId={modal.classId} close={close} />;
    case 'customize': return <Customize close={close} />;
    case 'help': return <Help close={close} />;
    case 'settings': return <SettingsModal close={close} open={open} />;
    case 'teacher': return <Teacher close={close} />;
    case 'quiz': return <Quiz close={close} />;
    case 'success': return <Success modal={modal} close={close} />;
    case 'block': {
      const lesson = BLOCK_LESSONS.find((l) => l.id === modal.lessonId);
      if (!lesson) return null;
      return (
        <div className="modal-backdrop" onClick={close}>
          <div className="modal-card max-w-5xl h-[92vh]" onClick={(e) => e.stopPropagation()}>
            <BlockCoding lesson={lesson} onClose={close} onComplete={(stars) => onLessonComplete(lesson.id, lesson.title, stars)} />
          </div>
        </div>
      );
    }
    case 'python': {
      const lesson = PY_LESSONS.find((l) => l.id === modal.lessonId);
      if (!lesson) return null;
      return (
        <div className="modal-backdrop" onClick={close}>
          <div className="modal-card max-w-5xl h-[92vh]" onClick={(e) => e.stopPropagation()}>
            <PythonCoding lesson={lesson} onClose={close} onComplete={(stars) => onLessonComplete(lesson.id, lesson.title, stars)} />
          </div>
        </div>
      );
    }
    case 'track': {
      const lists = { js: JS_LESSONS, sql: SQL_LESSONS, web: WEB_LESSONS } as const;
      const lesson = lists[modal.track].find((l) => l.id === modal.lessonId);
      if (!lesson) return null;
      const id = modal.track + lesson.id;
      return (
        <div className="modal-backdrop" onClick={close}>
          <div className="modal-card max-w-5xl h-[92vh]" onClick={(e) => e.stopPropagation()}>
            <TrackCoding track={modal.track} lesson={lesson} onClose={close} onComplete={(stars) => onLessonComplete(id, lesson.title, stars)} />
          </div>
        </div>
      );
    }
    case 'activity':
      return (
        <div className="modal-backdrop" onClick={close}>
          <div className="modal-card max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <Activities classId={modal.classId} onClose={close} onComplete={(stars) => onActivityComplete(modal.classId, stars)} />
          </div>
        </div>
      );
    default: return null;
  }
  void state;
}
