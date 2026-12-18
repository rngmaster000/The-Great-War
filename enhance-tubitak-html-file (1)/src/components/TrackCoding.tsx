import { useMemo, useRef, useState } from 'react';
import { Play, X, Lightbulb, Terminal, CheckCircle2, AlertCircle, Table2, Globe } from 'lucide-react';
import type { JsLesson, SqlLesson, WebLesson } from '../data/lessons';
import { SQL_TABLE } from '../data/lessons';
import { useGame, sfx } from '../lib/store';

export type Track = 'js' | 'sql' | 'web';

// ---------------- SQL mini motoru ----------------
interface SqlResult { cols: string[]; rows: (string | number)[][]; error?: string }

function runSql(query: string): SqlResult {
  const q = query.trim().replace(/;$/, '');
  const m = /^SELECT\s+(.+?)\s+FROM\s+(\w+)(.*)$/is.exec(q);
  if (!m) return { cols: [], rows: [], error: 'SELECT ... FROM ... biçiminde yazmalısın.' };
  if (m[2].toLowerCase() !== SQL_TABLE.name) return { cols: [], rows: [], error: `Tablo bulunamadı: ${m[2]}` };
  const rest = m[3] ?? '';
  let rows = SQL_TABLE.rows.map((r) => {
    const o: Record<string, string | number> = {};
    SQL_TABLE.cols.forEach((c, i) => (o[c] = r[i]));
    return o;
  });
  // WHERE
  const wm = /WHERE\s+(\w+)\s*(=|>=|<=|>|<|!=)\s*('[^']*'|\d+)/i.exec(rest);
  if (wm) {
    const [, col, op, rawVal] = wm;
    const val: string | number = rawVal.startsWith("'") ? rawVal.slice(1, -1) : Number(rawVal);
    rows = rows.filter((r) => {
      const cell = r[col];
      if (cell === undefined) return false;
      switch (op) {
        case '=': return cell === val;
        case '!=': return cell !== val;
        case '>': return (cell as number) > (val as number);
        case '<': return (cell as number) < (val as number);
        case '>=': return (cell as number) >= (val as number);
        case '<=': return (cell as number) <= (val as number);
      }
      return false;
    });
  }
  // ORDER BY
  const om = /ORDER\s+BY\s+(\w+)(\s+(ASC|DESC))?/i.exec(rest);
  if (om) {
    const col = om[1]; const dir = (om[3] ?? 'ASC').toUpperCase() === 'DESC' ? -1 : 1;
    rows = [...rows].sort((a, b) => {
      const av = a[col], bv = b[col];
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      return String(av).localeCompare(String(bv)) * dir;
    });
  }
  // LIMIT
  const lm = /LIMIT\s+(\d+)/i.exec(rest);
  if (lm) rows = rows.slice(0, Number(lm[1]));
  // sütunlar
  const colsRaw = m[1].trim();
  const cols = colsRaw === '*' ? SQL_TABLE.cols : colsRaw.split(',').map((c) => c.trim());
  for (const c of cols) {
    if (!SQL_TABLE.cols.includes(c)) return { cols: [], rows: [], error: `Sütun bulunamadı: ${c}` };
  }
  return { cols, rows: rows.map((r) => cols.map((c) => r[c])) };
}

// ---------------- ana bileşen ----------------
interface Props {
  track: Track;
  lesson: JsLesson | SqlLesson | WebLesson;
  onComplete: (stars: number) => void;
  onClose: () => void;
}

const TRACK_META: Record<Track, { name: string; icon: React.ReactNode; color: string }> = {
  js: { name: 'JavaScript Atölyesi', icon: <Terminal size={16} />, color: '#f2b134' },
  sql: { name: 'SQL Atölyesi', icon: <Table2 size={16} />, color: '#5aa9e6' },
  web: { name: 'Web Atölyesi', icon: <Globe size={16} />, color: '#3ec9a7' },
};

export default function TrackCoding({ track, lesson, onComplete, onClose }: Props) {
  const { sound } = useGame();
  const [code, setCode] = useState(() => (lesson as JsLesson).start ?? '');
  const [output, setOutput] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [sqlResult, setSqlResult] = useState<SqlResult | null>(null);
  const [webHtml, setWebHtml] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const meta = TRACK_META[track];
  const expectedSql = useMemo(() => (track === 'sql' ? runSql((lesson as SqlLesson).sol) : null), [track, lesson]);

  const finish = (ok: boolean, msg: string) => {
    setStatus(msg);
    if (ok) { sound(sfx.win); setTimeout(() => onComplete(3), 700); }
    else sound(sfx.error);
  };

  const run = () => {
    setError(null); setStatus(null); setOutput([]); setSqlResult(null);
    if (track === 'js') {
      const logs: string[] = [];
      try {
        const fn = new Function('console', code);
        fn({ log: (...a: any[]) => logs.push(a.map((v) => (typeof v === 'object' ? JSON.stringify(v) : String(v))).join(' ')) });
        setOutput(logs);
        const exp = (lesson as JsLesson).expect;
        const ok = logs.length === exp.length && logs.every((l, i) => l.trim() === exp[i].trim());
        finish(ok, ok ? 'Çıktı tam istediğin gibi!' : `Çıktı beklenenle uyuşmuyor. Beklenen:\n${exp.join('\n')}`);
      } catch (e: any) {
        setError(e?.message ?? 'Hata oluştu');
        sound(sfx.error);
      }
    } else if (track === 'sql') {
      const res = runSql(code);
      setSqlResult(res);
      if (res.error) { setError(res.error); sound(sfx.error); return; }
      const exp = expectedSql!;
      const ok = JSON.stringify(res.cols) === JSON.stringify(exp.cols) &&
        JSON.stringify(res.rows) === JSON.stringify(exp.rows);
      finish(ok, ok ? 'Sonuç doğru! SQL ustası oluyorsun.' : 'Sonuç beklenenle uyuşmuyor. İpucu butonuna bak!');
    } else {
      // web: önizleme + kontrol
      setWebHtml(code);
      setTimeout(() => {
        const doc = iframeRef.current?.contentDocument;
        if (!doc) { finish(false, 'Önizleme yüklenemedi.'); return; }
        const check = (lesson as WebLesson).check;
        let ok = false; let msg = '';
        if (check === 'h1') { const el = doc.querySelector('h1'); ok = !!el && !!el.textContent?.trim(); msg = ok ? 'Başlığın hazır!' : 'İçinde yazı olan bir <h1>…</h1> yazmalısın.'; }
        else if (check === 'p') { const el = doc.querySelector('p'); ok = !!el && !!el.textContent?.trim(); msg = ok ? 'Paragrafın hazır!' : 'İçinde yazı olan bir <p>…</p> yazmalısın.'; }
        else if (check === 'li') { ok = doc.querySelectorAll('li').length >= 2; msg = ok ? 'Listen hazır!' : 'En az 2 tane <li> maddesi olmalı.'; }
        else if (check === 'a') { const el = doc.querySelector('a'); ok = !!el && (el.getAttribute('href') ?? '').includes('meb.gov.tr'); msg = ok ? 'Bağlantın hazır!' : 'meb.gov.tr adresine giden bir <a href="…"> olmalı.'; }
        else if (check === 'style') {
          const els = doc.querySelectorAll('*');
          ok = [...els].some((el) => (el.getAttribute('style') ?? '').includes('red'));
          msg = ok ? 'Rengin hazır!' : 'style="color: red;" gibi bir renk vermelisin.';
        } else if (check === 'mini') {
          ok = !!doc.querySelector('h1') && !!doc.querySelector('p') && doc.querySelectorAll('li').length >= 2;
          msg = ok ? 'Mini sayfan hazır! Web ustası oldun.' : 'Başlık, paragraf ve en az 2 maddelik liste olmalı.';
        }
        finish(ok, msg);
      }, 350);
    }
  };

  const hint = () => {
    sound(sfx.pop);
    if (track === 'js') setCode((lesson as JsLesson).hint);
    else if (track === 'sql') setCode((lesson as SqlLesson).sol);
    else setCode((lesson as WebLesson).hint);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[#eef2f8]">
        <div className="min-w-0">
          <div className="text-[11px] font-extrabold tracking-wider uppercase" style={{ color: meta.color }}>{meta.name}</div>
          <h2 className="text-lg font-black text-[#22304a] truncate">{lesson.title}</h2>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="chip" style={{ background: meta.color + '22', color: meta.color }}>{lesson.concept}</span>
          <button className="icon-btn" onClick={onClose} aria-label="Kapat"><X size={18} /></button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto nice-scroll p-4 grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-3">
          <div className="bg-[#fff9ee] border border-[#ffe9a8] rounded-2xl p-3 flex gap-2 items-start">
            <Lightbulb size={18} className="text-[#f2b134] shrink-0 mt-0.5" />
            <div className="text-sm font-bold text-[#7a5b12] whitespace-pre-line">{lesson.tip}</div>
          </div>
          <div className="bg-[#e3f3ff] border border-[#bfe0f7] rounded-2xl p-3">
            <div className="text-xs font-extrabold text-[#3b82c4] uppercase tracking-wider mb-1">Görev</div>
            <p className="text-sm font-bold text-[#22304a]">{lesson.task}</p>
          </div>

          {track === 'sql' && (
            <div className="bg-white border border-[#eef2f8] rounded-2xl overflow-hidden">
              <div className="px-3 py-2 text-xs font-extrabold text-[#6c7a91] uppercase tracking-wider flex items-center gap-2">
                <Table2 size={14} /> ogrenciler tablosu
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#f4f8ff]">
                    {SQL_TABLE.cols.map((c) => <th key={c} className="px-3 py-1.5 text-left font-extrabold text-[#22304a]">{c}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {SQL_TABLE.rows.map((r, i) => (
                    <tr key={i} className="border-t border-[#eef2f8]">
                      {r.map((c, j) => <td key={j} className="px-3 py-1.5 font-bold text-[#2b3445]">{String(c)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {track === 'sql' && sqlResult && !sqlResult.error && (
            <div className="bg-white border border-[#eef2f8] rounded-2xl overflow-hidden anim-slideup">
              <div className="px-3 py-2 text-xs font-extrabold text-[#3ec9a7] uppercase tracking-wider">Sonucun</div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#e4fbf3]">
                    {sqlResult.cols.map((c) => <th key={c} className="px-3 py-1.5 text-left font-extrabold text-[#22304a]">{c}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {sqlResult.rows.map((r, i) => (
                    <tr key={i} className="border-t border-[#eef2f8]">
                      {r.map((c, j) => <td key={j} className="px-3 py-1.5 font-bold text-[#2b3445]">{String(c)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {track === 'web' && (
            <div className="bg-white border border-[#eef2f8] rounded-2xl overflow-hidden">
              <div className="px-3 py-2 text-xs font-extrabold text-[#6c7a91] uppercase tracking-wider flex items-center gap-2">
                <Globe size={14} /> Önizleme
              </div>
              <iframe
                ref={iframeRef}
                title="web-onizleme"
                className="w-full h-[220px] bg-white"
                sandbox="allow-same-origin"
                srcDoc={webHtml ?? '<p style="color:#999;font-family:sans-serif;padding:12px">Çalıştır\'a bas, sayfan burada görünecek.</p>'}
              />
            </div>
          )}

          {(track === 'js' || error || status) && (
            <div className="bg-[#22304a] rounded-2xl overflow-hidden">
              <div className="flex items-center gap-2 px-3 py-2 text-[#a8e6cf] text-xs font-extrabold uppercase tracking-wider">
                <Terminal size={14} /> Konsol
              </div>
              <div className="px-3 pb-3 min-h-[70px] max-h-[160px] overflow-y-auto nice-scroll font-mono text-[13px] text-[#e6edf7] whitespace-pre-line">
                {output.length === 0 && !error && !status && <span className="text-[#5b6b85]">Çıktı burada görünecek...</span>}
                {output.map((l, i) => <div key={i}>{l || ' '}</div>)}
                {error && <div className="text-[#ff8fb1] font-bold">{error}</div>}
                {status && (
                  <div className={`font-bold mt-1 flex items-start gap-1.5 ${status.includes('tam') || status.includes('doğru') || status.includes('hazır') ? 'text-[#a8e6cf]' : 'text-[#ffd166]'}`}>
                    {status.includes('tam') || status.includes('doğru') || status.includes('hazır')
                      ? <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                      : <AlertCircle size={15} className="shrink-0 mt-0.5" />}
                    <span className="whitespace-pre-line">{status}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <div>
            <div className="text-xs font-extrabold text-[#6c7a91] uppercase tracking-wider mb-2">Kod Editörü</div>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              className="w-full h-[300px] bg-[#1e2a3d] text-[#e6edf7] rounded-2xl p-4 font-mono text-[14px] leading-relaxed outline-none resize-none nice-scroll"
              placeholder="# Kodunu buraya yaz..."
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <button className="btn btn-primary flex-1 min-w-[130px]" onClick={run}>
              <Play size={18} /> Çalıştır
            </button>
            <button className="btn btn-secondary" onClick={hint}>
              <Lightbulb size={18} /> İpucu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
