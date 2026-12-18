// ============================================================
// Mini Python yorumlayıcısı — Kod Mahallesi
// Robot komutları (forward/turn) + print + temel Python
// ============================================================

export interface RobotStep { x: number; y: number; dir: number; bump?: boolean }
export interface LevelSpec {
  cols: number; rows: number; walls: [number, number][];
  start: { x: number; y: number; dir: number }; goal: { x: number; y: number };
}
export interface RunResult {
  output: string[];
  steps: RobotStep[];
  finalPos: { x: number; y: number; dir: number };
  error: string | null;
  bumps: number;
}

const TDIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

// ---------- değerler ----------
class PyFloat { constructor(public v: number) {} }
class PyFunc {
  constructor(public params: string[], public defaults: (any | undefined)[],
    public body: Stmt[], public env: Env, public name: string) {}
}
class PyBuiltin { constructor(public fn: (...a: any[]) => any, public name: string) {} }
class PyClass {
  constructor(public name: string, public methods: Map<string, any>, public parent: PyClass | null) {}
}
class PyInst {
  constructor(public cls: PyClass, public attrs: Map<string, any>) {}
}
class PyModule { constructor(public name: string, public attrs: Map<string, any>) {} }
class PyTuple { constructor(public items: Val[]) {} }

type Val = any;

class Env {
  vars = new Map<string, Val>();
  constructor(public parent: Env | null = null) {}
  get(name: string): Val {
    if (this.vars.has(name)) return this.vars.get(name);
    if (this.parent) return this.parent.get(name);
    return undefined;
  }
  set(name: string, v: Val) { this.vars.set(name, v); }
  has(name: string): boolean {
    return this.vars.has(name) || (this.parent ? this.parent.has(name) : false);
  }
}

class PyError extends Error {
  constructor(msg: string, public line: number) { super(msg); }
}

// ---------- Python str/repr ----------
function pyRepr(v: Val): string {
  if (v === null || v === undefined) return 'None';
  if (v === true) return 'True';
  if (v === false) return 'False';
  if (v instanceof PyFloat) return fmtFloat(v.v);
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return "'" + v.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
  if (Array.isArray(v)) return '[' + v.map(pyRepr).join(', ') + ']';
  if (v instanceof PyTuple) return '(' + v.items.map(pyRepr).join(', ') + (v.items.length === 1 ? ',' : '') + ')';
  if (v instanceof Map) {
    if (v.size === 0) return '{}';
    return '{' + [...v.entries()].map(([k, val]) => pyRepr(k) + ': ' + pyRepr(val)).join(', ') + '}';
  }
  if (v instanceof Set) {
    if (v.size === 0) return 'set()';
    return '{' + [...v].map(pyRepr).join(', ') + '}';
  }
  if (v instanceof PyInst) return `<${v.cls.name} nesnesi>`;
  return String(v);
}
function fmtFloat(n: number): string {
  if (Number.isNaN(n)) return 'nan';
  if (!Number.isFinite(n)) return n > 0 ? 'inf' : '-inf';
  if (Number.isInteger(n)) return n.toFixed(1);
  return String(n);
}
function pyStr(v: Val): string {
  if (typeof v === 'string') return v;
  return pyRepr(v);
}
function unwrap(v: Val): number {
  if (v instanceof PyFloat) return v.v;
  return v as number;
}
function isNum(v: Val): boolean { return typeof v === 'number' || v instanceof PyFloat; }
function truthy(v: Val): boolean {
  if (v === null || v === undefined || v === false) return false;
  if (v instanceof PyFloat) return v.v !== 0;
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string') return v.length > 0;
  if (Array.isArray(v)) return v.length > 0;
  if (v instanceof PyTuple) return v.items.length > 0;
  if (v instanceof Map || v instanceof Set) return v.size > 0;
  return true;
}

// ---------- satır ön işleme ----------
interface Line { indent: number; text: string; no: number }
function stripComment(s: string): string {
  let q: string | null = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; }
    else if (c === '"' || c === "'") q = c;
    else if (c === '#') return s.slice(0, i);
  }
  return s;
}
function preprocess(src: string): Line[] {
  const out: Line[] = [];
  src.split('\n').forEach((raw, idx) => {
    const noComment = stripComment(raw.replace(/\t/g, '    '));
    const text = noComment.trim();
    if (!text) return;
    const indent = noComment.length - noComment.trimStart().length;
    out.push({ indent, text, no: idx + 1 });
  });
  return out;
}

// ---------- ifade tokenizer ----------
interface Tok { t: 'num' | 'str' | 'name' | 'op' | 'fstr'; v: string }
function tokenize(s: string, line: number): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === ' ' || c === '\t') { i++; continue; }
    // f-string
    if ((c === 'f' || c === 'F') && (s[i + 1] === '"' || s[i + 1] === "'")) {
      const q = s[i + 1]; let j = i + 2; let buf = '';
      while (j < s.length && s[j] !== q) { if (s[j] === '\\') { buf += s[j] + (s[j + 1] ?? ''); j += 2; } else { buf += s[j]; j++; } }
      toks.push({ t: 'fstr', v: buf }); i = j + 1; continue;
    }
    if (c === '"' || c === "'") {
      const q = c; let j = i + 1; let buf = '';
      while (j < s.length && s[j] !== q) { if (s[j] === '\\') { buf += s[j] + (s[j + 1] ?? ''); j += 2; } else { buf += s[j]; j++; } }
      toks.push({ t: 'str', v: unescapeStr(buf) }); i = j + 1; continue;
    }
    if (/[0-9]/.test(c)) {
      let j = i; let dot = false;
      while (j < s.length && /[0-9.]/.test(s[j])) { if (s[j] === '.') { if (dot) break; dot = true; } j++; }
      toks.push({ t: 'num', v: s.slice(i, j) }); i = j; continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i; while (j < s.length && /[A-Za-z0-9_]/.test(s[j])) j++;
      toks.push({ t: 'name', v: s.slice(i, j) }); i = j; continue;
    }
    const two = s.slice(i, i + 2);
    if (['**', '//', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%='].includes(two)) {
      toks.push({ t: 'op', v: two }); i += 2; continue;
    }
    if ('+-*/%<>=()[]{},:.'.includes(c)) { toks.push({ t: 'op', v: c }); i++; continue; }
    throw new PyError(`Beklenmeyen karakter: "${c}"`, line);
  }
  return toks;
}
function unescapeStr(s: string): string {
  return s.replace(/\\(.)/g, (_, c) => {
    switch (c) {
      case 'n': return '\n'; case 't': return '\t'; case 'r': return '\r';
      case '\\': return '\\'; case "'": return "'"; case '"': return '"';
      default: return c;
    }
  });
}

// ---------- AST ----------
type Expr =
  | { k: 'num'; v: number; f: boolean }
  | { k: 'str'; v: string }
  | { k: 'fstr'; v: string }
  | { k: 'name'; v: string }
  | { k: 'bool'; v: boolean }
  | { k: 'none' }
  | { k: 'bin'; op: string; l: Expr; r: Expr }
  | { k: 'un'; op: string; e: Expr }
  | { k: 'call'; fn: Expr; args: Expr[]; kwargs: [string, Expr][] }
  | { k: 'attr'; obj: Expr; name: string }
  | { k: 'index'; obj: Expr; idx: Expr }
  | { k: 'slice'; obj: Expr; a: Expr | null; b: Expr | null; c: Expr | null }
  | { k: 'list'; items: Expr[] }
  | { k: 'dict'; pairs: [Expr, Expr][] }
  | { k: 'set'; items: Expr[] }
  | { k: 'lambda'; params: string[]; body: Expr }
  | { k: 'comp'; expr: Expr; var: string; iter: Expr; cond: Expr | null };

type Stmt =
  | { k: 'assign'; targets: Expr[]; value: Expr; line: number }
  | { k: 'aug'; target: Expr; op: string; value: Expr; line: number }
  | { k: 'expr'; e: Expr; line: number }
  | { k: 'for'; var: string[]; iter: Expr; body: Stmt[]; line: number }
  | { k: 'while'; cond: Expr; body: Stmt[]; line: number }
  | { k: 'if'; branches: [Expr, Stmt[]][]; elseBody: Stmt[] | null; line: number }
  | { k: 'def'; name: string; params: string[]; defaults: (Expr | null)[]; body: Stmt[]; line: number }
  | { k: 'class'; name: string; parent: string | null; body: Stmt[]; line: number }
  | { k: 'return'; e: Expr | null; line: number }
  | { k: 'import'; name: string; line: number }
  | { k: 'from'; mod: string; names: string[]; line: number }
  | { k: 'try'; body: Stmt[]; handler: Stmt[]; line: number }
  | { k: 'pass'; line: number }
  | { k: 'break'; line: number }
  | { k: 'continue'; line: number };

// ---------- ifade parser ----------
class ExprParser {
  pos = 0;
  constructor(public toks: Tok[], public line: number) {}
  peek(): Tok | undefined { return this.toks[this.pos]; }
  next(): Tok | undefined { return this.toks[this.pos++]; }
  expectOp(v: string) {
    const t = this.next();
    if (!t || t.t !== 'op' || t.v !== v) throw new PyError(`"${v}" bekleniyordu`, this.line);
  }
  isOp(v: string): boolean { const t = this.peek(); return !!t && t.t === 'op' && t.v === v; }
  isName(v: string): boolean { const t = this.peek(); return !!t && t.t === 'name' && t.v === v; }
  atEnd(): boolean { return this.pos >= this.toks.length; }

  parseExpr(): Expr { return this.parseOr(); }
  parseOr(): Expr {
    let l = this.parseAnd();
    while (this.isName('or')) { this.next(); l = { k: 'bin', op: 'or', l, r: this.parseAnd() }; }
    return l;
  }
  parseAnd(): Expr {
    let l = this.parseNot();
    while (this.isName('and')) { this.next(); l = { k: 'bin', op: 'and', l, r: this.parseNot() }; }
    return l;
  }
  parseNot(): Expr {
    if (this.isName('not')) { this.next(); return { k: 'un', op: 'not', e: this.parseNot() }; }
    return this.parseCompare();
  }
  parseCompare(): Expr {
    let l = this.parseAdd();
    for (;;) {
      const t = this.peek();
      if (t && t.t === 'op' && ['==', '!=', '<', '<=', '>', '>='].includes(t.v)) {
        this.next(); l = { k: 'bin', op: t.v, l, r: this.parseAdd() };
      } else if (this.isName('in')) {
        this.next(); l = { k: 'bin', op: 'in', l, r: this.parseAdd() };
      } else if (this.isName('not')) {
        const save = this.pos; this.next();
        if (this.isName('in')) { this.next(); l = { k: 'bin', op: 'not in', l, r: this.parseAdd() }; }
        else { this.pos = save; break; }
      } else break;
    }
    return l;
  }
  parseAdd(): Expr {
    let l = this.parseMul();
    while (this.isOp('+') || this.isOp('-')) { const op = this.next()!.v; l = { k: 'bin', op, l, r: this.parseMul() }; }
    return l;
  }
  parseMul(): Expr {
    let l = this.parsePow();
    while (this.isOp('*') || this.isOp('/') || this.isOp('//') || this.isOp('%')) {
      const op = this.next()!.v; l = { k: 'bin', op, l, r: this.parsePow() };
    }
    return l;
  }
  parsePow(): Expr {
    const base = this.parseUnary();
    if (this.isOp('**')) { this.next(); return { k: 'bin', op: '**', l: base, r: this.parsePow() }; }
    return base;
  }
  parseUnary(): Expr {
    if (this.isOp('-')) { this.next(); return { k: 'un', op: '-', e: this.parseUnary() }; }
    if (this.isOp('+')) { this.next(); return { k: 'un', op: '+', e: this.parseUnary() }; }
    return this.parsePostfix();
  }
  parsePostfix(): Expr {
    let e = this.parsePrimary();
    for (;;) {
      if (this.isOp('(')) {
        this.next();
        const args: Expr[] = []; const kwargs: [string, Expr][] = [];
        if (!this.isOp(')')) {
          for (;;) {
            // kwarg?
            const t = this.peek(); const t2 = this.toks[this.pos + 1];
            if (t && t.t === 'name' && t2 && t2.t === 'op' && t2.v === '=') {
              const name = this.next()!.v; this.next();
              kwargs.push([name, this.parseExpr()]);
            } else args.push(this.parseExpr());
            if (this.isOp(',')) { this.next(); continue; }
            break;
          }
        }
        this.expectOp(')');
        e = { k: 'call', fn: e, args, kwargs };
      } else if (this.isOp('[')) {
        this.next();
        // slice?
        let a: Expr | null = null;
        if (!this.isOp(':') && !this.isOp(']')) a = this.parseExpr();
        if (this.isOp(':')) {
          this.next();
          let b: Expr | null = null; let c: Expr | null = null;
          if (!this.isOp(':') && !this.isOp(']')) b = this.parseExpr();
          if (this.isOp(':')) { this.next(); if (!this.isOp(']')) c = this.parseExpr(); }
          this.expectOp(']');
          e = { k: 'slice', obj: e, a, b, c };
        } else {
          this.expectOp(']');
          e = { k: 'index', obj: e, idx: a! };
        }
      } else if (this.isOp('.')) {
        this.next();
        const t = this.next();
        if (!t || t.t !== 'name') throw new PyError('Nitelik adı bekleniyordu', this.line);
        e = { k: 'attr', obj: e, name: t.v };
      } else break;
    }
    return e;
  }
  parsePrimary(): Expr {
    const t = this.next();
    if (!t) throw new PyError('İfade eksik', this.line);
    if (t.t === 'num') {
      const isFloat = t.v.includes('.');
      return { k: 'num', v: parseFloat(t.v), f: isFloat };
    }
    if (t.t === 'str') return { k: 'str', v: t.v };
    if (t.t === 'fstr') return { k: 'fstr', v: t.v };
    if (t.t === 'name') {
      if (t.v === 'True') return { k: 'bool', v: true };
      if (t.v === 'False') return { k: 'bool', v: false };
      if (t.v === 'None') return { k: 'none' };
      if (t.v === 'lambda') {
        const params: string[] = [];
        for (;;) {
          const p = this.next();
          if (!p || p.t !== 'name') throw new PyError('lambda parametresi bekleniyordu', this.line);
          params.push(p.v);
          if (this.isOp(',')) { this.next(); continue; }
          break;
        }
        this.expectOp(':');
        return { k: 'lambda', params, body: this.parseExpr() };
      }
      return { k: 'name', v: t.v };
    }
    if (t.t === 'op' && t.v === '(') {
      const e = this.parseExpr();
      this.expectOp(')');
      return e;
    }
    if (t.t === 'op' && t.v === '[') {
      if (this.isOp(']')) { this.next(); return { k: 'list', items: [] }; }
      const first = this.parseExpr();
      if (this.isName('for')) {
        this.next();
        const v = this.next();
        if (!v || v.t !== 'name') throw new PyError('Değişken adı bekleniyordu', this.line);
        if (!this.isName('in')) throw new PyError('"in" bekleniyordu', this.line);
        this.next();
        const iter = this.parseExpr();
        let cond: Expr | null = null;
        if (this.isName('if')) { this.next(); cond = this.parseExpr(); }
        this.expectOp(']');
        return { k: 'comp', expr: first, var: v.v, iter, cond };
      }
      const items = [first];
      while (this.isOp(',')) { this.next(); if (this.isOp(']')) break; items.push(this.parseExpr()); }
      this.expectOp(']');
      return { k: 'list', items };
    }
    if (t.t === 'op' && t.v === '{') {
      if (this.isOp('}')) { this.next(); return { k: 'dict', pairs: [] }; }
      const first = this.parseExpr();
      if (this.isOp(':')) {
        this.next();
        const pairs: [Expr, Expr][] = [[first, this.parseExpr()]];
        while (this.isOp(',')) { this.next(); const k = this.parseExpr(); this.expectOp(':'); pairs.push([k, this.parseExpr()]); }
        this.expectOp('}');
        return { k: 'dict', pairs };
      }
      const items = [first];
      while (this.isOp(',')) { this.next(); items.push(this.parseExpr()); }
      this.expectOp('}');
      return { k: 'set', items };
    }
    throw new PyError(`Beklenmeyen ifade: "${t.v}"`, this.line);
  }
}

function parseExprStr(s: string, line: number): Expr {
  const p = new ExprParser(tokenize(s, line), line);
  const e = p.parseExpr();
  if (!p.atEnd()) throw new PyError('Satırın sonunda fazladan ifade var', line);
  return e;
}

// ---------- ifade bloğu parser ----------
function findTopLevel(s: string, targets: string[]): { idx: number; op: string } | null {
  const toks = tokenize(s, 0);
  let depth = 0;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.t === 'op' && ['(', '[', '{'].includes(t.v)) depth++;
    if (t.t === 'op' && [')', ']', '}'].includes(t.v)) depth--;
    if (depth === 0 && t.t === 'op' && targets.includes(t.v)) {
      // pozisyonu string içinde bulmak için token sırasından yaklaşık hesapla
      return { idx: i, op: t.v };
    }
  }
  return null;
}

function parseBlock(lines: Line[], start: number, parentIndent: number): { stmts: Stmt[]; next: number } {
  const stmts: Stmt[] = [];
  let i = start;
  let blockIndent: number | null = null;
  while (i < lines.length) {
    const ln = lines[i];
    if (ln.indent <= parentIndent) break;
    if (blockIndent === null) blockIndent = ln.indent;
    if (ln.indent < blockIndent) break;
    if (ln.indent > blockIndent) throw new PyError('Girinti hatası: satır çok içeride', ln.no);
    const text = ln.text;
    const firstWord = text.split(/[\s(:]/)[0];

    if (firstWord === 'for') {
      const m = /^for\s+(.+?)\s+in\s+(.+):$/.exec(text);
      if (!m) throw new PyError('for satırı hatalı', ln.no);
      const vars = m[1].split(',').map((x) => x.trim());
      const iter = parseExprStr(m[2], ln.no);
      const body = parseBlock(lines, i + 1, ln.indent);
      stmts.push({ k: 'for', var: vars, iter, body: body.stmts, line: ln.no });
      i = body.next; continue;
    }
    if (firstWord === 'while') {
      const m = /^while\s+(.+):$/.exec(text);
      if (!m) throw new PyError('while satırı hatalı', ln.no);
      const cond = parseExprStr(m[1], ln.no);
      const body = parseBlock(lines, i + 1, ln.indent);
      stmts.push({ k: 'while', cond, body: body.stmts, line: ln.no });
      i = body.next; continue;
    }
    if (firstWord === 'if') {
      const m = /^if\s+(.+):$/.exec(text);
      if (!m) throw new PyError('if satırı hatalı', ln.no);
      const branches: [Expr, Stmt[]][] = [];
      let cond = parseExprStr(m[1], ln.no);
      let body = parseBlock(lines, i + 1, ln.indent);
      branches.push([cond, body.stmts]);
      i = body.next;
      let elseBody: Stmt[] | null = null;
      while (i < lines.length && lines[i].indent === ln.indent) {
        const t2 = lines[i].text;
        const em = /^elif\s+(.+):$/.exec(t2);
        if (em) {
          cond = parseExprStr(em[1], lines[i].no);
          body = parseBlock(lines, i + 1, ln.indent);
          branches.push([cond, body.stmts]);
          i = body.next; continue;
        }
        if (/^else:$/.test(t2)) {
          body = parseBlock(lines, i + 1, ln.indent);
          elseBody = body.stmts;
          i = body.next;
        }
        break;
      }
      stmts.push({ k: 'if', branches, elseBody, line: ln.no });
      continue;
    }
    if (firstWord === 'def') {
      const m = /^def\s+([A-Za-z_]\w*)\s*\((.*)\):$/.exec(text);
      if (!m) throw new PyError('def satırı hatalı', ln.no);
      const params: string[] = []; const defaults: (Expr | null)[] = [];
      const rawParams = m[2].trim();
      if (rawParams) {
        for (const part of rawParams.split(',')) {
          const [nm, def] = part.split('=').map((x) => x.trim());
          params.push(nm);
          defaults.push(def ? parseExprStr(def, ln.no) : null);
        }
      }
      const body = parseBlock(lines, i + 1, ln.indent);
      stmts.push({ k: 'def', name: m[1], params, defaults, body: body.stmts, line: ln.no });
      i = body.next; continue;
    }
    if (firstWord === 'class') {
      const m = /^class\s+([A-Za-z_]\w*)\s*(?:\(\s*([A-Za-z_]\w*)\s*\))?:$/.exec(text);
      if (!m) throw new PyError('class satırı hatalı', ln.no);
      const body = parseBlock(lines, i + 1, ln.indent);
      stmts.push({ k: 'class', name: m[1], parent: m[2] ?? null, body: body.stmts, line: ln.no });
      i = body.next; continue;
    }
    if (firstWord === 'try') {
      if (!/^try:$/.test(text)) throw new PyError('try satırı hatalı', ln.no);
      const body = parseBlock(lines, i + 1, ln.indent);
      i = body.next;
      let handler: Stmt[] = [];
      if (i < lines.length && lines[i].indent === ln.indent && /^except/.test(lines[i].text)) {
        const h = parseBlock(lines, i + 1, ln.indent);
        handler = h.stmts; i = h.next;
      }
      stmts.push({ k: 'try', body: body.stmts, handler, line: ln.no });
      continue;
    }
    if (firstWord === 'return') {
      const rest = text.slice(6).trim();
      stmts.push({ k: 'return', e: rest ? parseExprStr(rest, ln.no) : null, line: ln.no });
      i++; continue;
    }
    if (firstWord === 'import') {
      const m = /^import\s+([A-Za-z_]\w*)/.exec(text);
      if (!m) throw new PyError('import satırı hatalı', ln.no);
      stmts.push({ k: 'import', name: m[1], line: ln.no });
      i++; continue;
    }
    if (firstWord === 'from') {
      const m = /^from\s+([A-Za-z_]\w*)\s+import\s+(.+)$/.exec(text);
      if (!m) throw new PyError('from satırı hatalı', ln.no);
      stmts.push({ k: 'from', mod: m[1], names: m[2].split(',').map((x) => x.trim()), line: ln.no });
      i++; continue;
    }
    if (text === 'pass') { stmts.push({ k: 'pass', line: ln.no }); i++; continue; }
    if (text === 'break') { stmts.push({ k: 'break', line: ln.no }); i++; continue; }
    if (text === 'continue') { stmts.push({ k: 'continue', line: ln.no }); i++; continue; }

    // atama / artırılmış atama / ifade
    const aug = findTopLevel(text, ['+=', '-=', '*=', '/=', '//=', '%=']);
    if (aug) {
      const toks = tokenize(text, ln.no);
      const lhsToks = toks.slice(0, aug.idx);
      const rhsToks = toks.slice(aug.idx + 1);
      const lhs = new ExprParser(lhsToks, ln.no).parseExpr();
      const rhs = new ExprParser(rhsToks, ln.no).parseExpr();
      stmts.push({ k: 'aug', target: lhs, op: aug.op.slice(0, -1), value: rhs, line: ln.no });
      i++; continue;
    }
    const eq = findTopLevel(text, ['=']);
    if (eq) {
      const toks = tokenize(text, ln.no);
      const lhsToks = toks.slice(0, eq.idx);
      const rhsToks = toks.slice(eq.idx + 1);
      // LHS virgülle ayrılmış hedefler olabilir
      const targets: Expr[] = [];
      let cur: Tok[] = []; let depth = 0;
      for (const t of lhsToks) {
        if (t.t === 'op' && ['(', '[', '{'].includes(t.v)) depth++;
        if (t.t === 'op' && [')', ']', '}'].includes(t.v)) depth--;
        if (depth === 0 && t.t === 'op' && t.v === ',') { targets.push(new ExprParser(cur, ln.no).parseExpr()); cur = []; }
        else cur.push(t);
      }
      if (cur.length) targets.push(new ExprParser(cur, ln.no).parseExpr());
      // RHS virgülle ayrılmış olabilir (paket açma)
      const rhsExprs: Expr[] = [];
      let curR: Tok[] = []; let depthR = 0;
      for (const t of rhsToks) {
        if (t.t === 'op' && ['(', '[', '{'].includes(t.v)) depthR++;
        if (t.t === 'op' && [')', ']', '}'].includes(t.v)) depthR--;
        if (depthR === 0 && t.t === 'op' && t.v === ',') { rhsExprs.push(new ExprParser(curR, ln.no).parseExpr()); curR = []; }
        else curR.push(t);
      }
      if (curR.length) rhsExprs.push(new ExprParser(curR, ln.no).parseExpr());
      const value: Expr = rhsExprs.length === 1 ? rhsExprs[0] : { k: 'list', items: rhsExprs };
      stmts.push({ k: 'assign', targets, value, line: ln.no });
      i++; continue;
    }
    stmts.push({ k: 'expr', e: parseExprStr(text, ln.no), line: ln.no });
    i++;
  }
  return { stmts, next: i };
}

// ---------- yorumlayıcı ----------
class ReturnEx { constructor(public v: Val) {} }
class BreakEx {}
class ContinueEx {}

export class Interpreter {
  outputBuf = '';
  steps: RobotStep[] = [];
  bumps = 0;
  counter = 0;
  maxSteps = 30000;
  robot: { x: number; y: number; dir: number } | null = null;
  level: LevelSpec | null = null;
  wallSet = new Set<string>();
  global = new Env();

  constructor(level: LevelSpec | null) {
    this.level = level;
    if (level) {
      this.robot = { ...level.start };
      this.wallSet = new Set(level.walls.map(([x, y]) => `${x},${y}`));
    }
    this.installBuiltins();
  }

  tick(line: number) {
    if (++this.counter > this.maxSteps) throw new PyError('Çok fazla adım! Sonsuz döngü olabilir.', line);
  }

  installBuiltins() {
    const g = this.global;
    const B = (name: string, fn: (...a: any[]) => any) => g.set(name, new PyBuiltin(fn, name));
    B('print', (...args: any[]) => {
      const kw = args.length && args[args.length - 1] && args[args.length - 1].__kwargs ? args.pop() : null;
      const sep = kw?.sep ?? ' ';
      const end = kw?.end ?? '\n';
      this.outputBuf += args.map(pyStr).join(sep) + end;
      return null;
    });
    B('len', (v: Val) => {
      if (typeof v === 'string') return v.length;
      if (Array.isArray(v)) return v.length;
      if (v instanceof PyTuple) return v.items.length;
      if (v instanceof Map || v instanceof Set) return v.size;
      throw new Error('len() için uygun değil');
    });
    B('str', (v: Val) => pyStr(v));
    B('int', (v: Val) => {
      if (typeof v === 'string') return parseInt(v, 10);
      if (v instanceof PyFloat) return Math.trunc(v.v);
      if (typeof v === 'boolean') return v ? 1 : 0;
      return Math.trunc(v as number);
    });
    B('float', (v: Val) => new PyFloat(typeof v === 'string' ? parseFloat(v) : unwrap(v)));
    B('bool', (v: Val) => truthy(v));
    B('list', (v?: Val) => (v === undefined ? [] : v instanceof PyTuple ? [...v.items] : Array.isArray(v) ? [...v] : [...v]));
    B('dict', () => new Map());
    B('set', (v?: Val) => new Set(v ?? []));
    B('range', (...args: number[]) => {
      const nums = args.map((a) => unwrap(a));
      let [a, b, step] = [0, 0, 1];
      if (nums.length === 1) { a = 0; b = nums[0]; }
      else if (nums.length >= 2) { a = nums[0]; b = nums[1]; step = nums[2] ?? 1; }
      const out: number[] = [];
      if (step > 0) for (let i = a; i < b; i += step) out.push(i);
      else for (let i = a; i > b; i += step) out.push(i);
      return out;
    });
    B('sum', (v: Val[]) => v.reduce((s, x) => s + unwrap(x), 0));
    B('min', (...args: any[]) => {
      const arr = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
      return arr.reduce((m, x) => (unwrap(x) < unwrap(m) ? x : m));
    });
    B('max', (...args: any[]) => {
      const arr = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
      return arr.reduce((m, x) => (unwrap(x) > unwrap(m) ? x : m));
    });
    B('abs', (v: Val) => (v instanceof PyFloat ? new PyFloat(Math.abs(v.v)) : Math.abs(v as number)));
    B('round', (v: Val, n?: number) => {
      const x = unwrap(v);
      if (n === undefined) return Math.round(x);
      const f = Math.pow(10, unwrap(n));
      return new PyFloat(Math.round(x * f) / f);
    });
    B('sorted', (v: Val[], ...rest: any[]) => {
      const arr = [...v];
      const kw = rest.find((r) => r && r.__kwargs);
      const key = kw?.key;
      const rev = kw?.reverse;
      arr.sort((a, b) => {
        const ka = key ? callValue(key, [a], this) : a;
        const kb = key ? callValue(key, [b], this) : b;
        const d = cmpVals(ka, kb);
        return rev ? -d : d;
      });
      return arr;
    });
    B('reversed', (v: Val) => (Array.isArray(v) ? [...v].reverse() : typeof v === 'string' ? v.split('').reverse().join('') : [...v].reverse()));
    B('enumerate', (v: Val[], start = 0) => [...v].map((x, i) => new PyTuple([unwrap(start) + i, x])));
    B('zip', (...lists: Val[][]) => {
      const n = Math.min(...lists.map((l) => l.length));
      const out: Val[] = [];
      for (let i = 0; i < n; i++) out.push(new PyTuple(lists.map((l) => l[i])));
      return out;
    });
    B('any', (v: Val[]) => v.some(truthy));
    B('all', (v: Val[]) => v.every(truthy));
    B('map', (fn: Val, v: Val[]) => v.map((x) => callValue(fn, [x], this)));
    B('filter', (fn: Val, v: Val[]) => v.filter((x) => truthy(callValue(fn, [x], this))));
    B('input', () => { throw new Error('input() bu ortamda kullanılamaz'); });

    // robot komutları
    B('forward', (n: Val = 1) => { this.doForward(unwrap(n) || 1); return null; });
    B('turn_left', () => { this.doTurn(-1); return null; });
    B('turn_right', () => { this.doTurn(1); return null; });
    B('wall_ahead', () => this.isWallAhead());
    B('at_goal', () => !!this.level && !!this.robot && this.robot.x === this.level.goal.x && this.robot.y === this.level.goal.y);

    // math modülü
    const math = new PyModule('math', new Map());
    const M = (name: string, fn: (...a: any[]) => any) => math.attrs.set(name, new PyBuiltin(fn, name));
    M('sqrt', (v: Val) => new PyFloat(Math.sqrt(unwrap(v))));
    M('floor', (v: Val) => Math.floor(unwrap(v)));
    M('ceil', (v: Val) => Math.ceil(unwrap(v)));
    M('sin', (v: Val) => new PyFloat(Math.sin(unwrap(v))));
    M('cos', (v: Val) => new PyFloat(Math.cos(unwrap(v))));
    M('pow', (a: Val, b: Val) => new PyFloat(Math.pow(unwrap(a), unwrap(b))));
    M('log', (v: Val) => new PyFloat(Math.log(unwrap(v))));
    M('abs', (v: Val) => (v instanceof PyFloat ? new PyFloat(Math.abs(v.v)) : Math.abs(v as number)));
    math.attrs.set('pi', new PyFloat(Math.PI));
    math.attrs.set('e', new PyFloat(Math.E));
    g.set('math', math);
  }

  isWallAhead(): boolean {
    if (!this.robot || !this.level) return false;
    const [dx, dy] = TDIRS[this.robot.dir];
    const nx = this.robot.x + dx, ny = this.robot.y + dy;
    if (nx < 0 || ny < 0 || nx >= this.level.cols || ny >= this.level.rows) return true;
    return this.wallSet.has(`${nx},${ny}`);
  }
  doForward(n: number) {
    if (!this.robot || !this.level) return;
    for (let i = 0; i < n; i++) {
      if (this.steps.length > 600) throw new Error('Robot çok fazla adım attı!');
      const [dx, dy] = TDIRS[this.robot.dir];
      const nx = this.robot.x + dx, ny = this.robot.y + dy;
      const oob = nx < 0 || ny < 0 || nx >= this.level.cols || ny >= this.level.rows;
      if (oob || this.wallSet.has(`${nx},${ny}`)) {
        this.bumps++;
        this.steps.push({ x: this.robot.x, y: this.robot.y, dir: this.robot.dir, bump: true });
      } else {
        this.robot.x = nx; this.robot.y = ny;
        this.steps.push({ x: nx, y: ny, dir: this.robot.dir });
      }
    }
  }
  doTurn(d: number) {
    if (!this.robot) return;
    this.robot.dir = (this.robot.dir + d + 4) % 4;
    this.steps.push({ x: this.robot.x, y: this.robot.y, dir: this.robot.dir });
  }

  run(src: string): RunResult {
    let error: string | null = null;
    try {
      const lines = preprocess(src);
      const { stmts } = parseBlock(lines, 0, -1);
      this.execBlock(stmts, this.global);
    } catch (e: any) {
      if (e instanceof ReturnEx) { /* üst seviyede return */ }
      else if (e instanceof PyError) error = `Satır ${e.line}: ${e.message}`;
      else error = e?.message ?? 'Bilinmeyen hata';
    }
    const output = this.outputBuf.split('\n');
    if (output.length && output[output.length - 1] === '') output.pop();
    return {
      output,
      steps: this.steps,
      finalPos: this.robot ? { ...this.robot } : { x: 0, y: 0, dir: 0 },
      error,
      bumps: this.bumps,
    };
  }

  execBlock(stmts: Stmt[], env: Env) {
    for (const s of stmts) this.execStmt(s, env);
  }

  execStmt(s: Stmt, env: Env) {
    this.tick(s.line);
    switch (s.k) {
      case 'pass': return;
      case 'break': throw new BreakEx();
      case 'continue': throw new ContinueEx();
      case 'return': throw new ReturnEx(s.e ? this.eval(s.e, env) : null);
      case 'expr': this.eval(s.e, env); return;
      case 'assign': {
        const v = this.eval(s.value, env);
        if (s.targets.length > 1 && (Array.isArray(v) || v instanceof PyTuple)) {
          const arr = Array.isArray(v) ? v : v.items;
          s.targets.forEach((t, i) => this.assignTarget(t, arr[i] ?? null, env, s.line));
        } else {
          for (const t of s.targets) this.assignTarget(t, v, env, s.line);
        }
        return;
      }
      case 'aug': {
        const cur = this.eval(s.target, env);
        const rhs = this.eval(s.value, env);
        this.assignTarget(s.target, this.binOp(s.op, cur, rhs, s.line), env, s.line);
        return;
      }
      case 'for': {
        const iter = this.eval(s.iter, env);
        const items = toIterable(iter, s.line);
        for (const item of items) {
          this.tick(s.line);
          this.assignVars(s.var, item, env, s.line);
          try { this.execBlock(s.body, env); }
          catch (e) { if (e instanceof BreakEx) break; if (e instanceof ContinueEx) continue; throw e; }
        }
        return;
      }
      case 'while': {
        let guard = 0;
        while (truthy(this.eval(s.cond, env))) {
          if (++guard > 10000) throw new PyError('while döngüsü çok uzun sürdü', s.line);
          this.tick(s.line);
          try { this.execBlock(s.body, env); }
          catch (e) { if (e instanceof BreakEx) break; if (e instanceof ContinueEx) continue; throw e; }
        }
        return;
      }
      case 'if': {
        for (const [cond, body] of s.branches) {
          if (truthy(this.eval(cond, env))) { this.execBlock(body, env); return; }
        }
        if (s.elseBody) this.execBlock(s.elseBody, env);
        return;
      }
      case 'def': {
        env.set(s.name, new PyFunc(s.params, s.defaults.map((d) => (d ? { __expr: d } : undefined)), s.body, env, s.name));
        return;
      }
      case 'class': {
        const methods = new Map<string, any>();
        let parent: PyClass | null = null;
        if (s.parent) {
          const pv = env.get(s.parent);
          if (pv instanceof PyClass) parent = pv;
          else throw new PyError(`Üst sınıf bulunamadı: ${s.parent}`, s.line);
        }
        const classEnv = new Env(env);
        for (const st of s.body) {
          if (st.k === 'def') {
            methods.set(st.name, new PyFunc(st.params, st.defaults.map((d) => (d ? { __expr: d } : undefined)), st.body, classEnv, st.name));
          }
        }
        env.set(s.name, new PyClass(s.name, methods, parent));
        return;
      }
      case 'import': {
        const v = env.get(s.name) ?? this.global.get(s.name);
        if (v !== undefined) env.set(s.name, v);
        else throw new PyError(`Modül bulunamadı: ${s.name}`, s.line);
        return;
      }
      case 'from': {
        const mod = env.get(s.mod) ?? this.global.get(s.mod);
        if (mod instanceof PyModule) {
          for (const n of s.names) {
            const v = mod.attrs.get(n);
            if (v !== undefined) env.set(n, v);
          }
        }
        return;
      }
      case 'try': {
        try { this.execBlock(s.body, env); }
        catch (e) {
          if (e instanceof ReturnEx || e instanceof BreakEx || e instanceof ContinueEx) throw e;
          this.execBlock(s.handler, env);
        }
        return;
      }
    }
  }

  assignVars(names: string[], value: Val, env: Env, line: number) {
    if (names.length === 1) { env.set(names[0], value); return; }
    const arr = Array.isArray(value) ? value : value instanceof PyTuple ? value.items : null;
    if (arr) {
      names.forEach((n, i) => env.set(n, arr[i] ?? null));
    } else throw new PyError('Paket açma (unpacking) hatası', line);
  }

  assignTarget(t: Expr, v: Val, env: Env, line: number) {
    if (t.k === 'name') { env.set(t.v, v); return; }
    if (t.k === 'attr') {
      const obj = this.eval(t.obj, env);
      if (obj instanceof PyInst) { obj.attrs.set(t.name, v); return; }
      if (obj instanceof PyModule) { obj.attrs.set(t.name, v); return; }
      throw new PyError('Nesneye özellik atanamadı', line);
    }
    if (t.k === 'index') {
      const obj = this.eval(t.obj, env);
      const idx = this.eval(t.idx, env);
      if (Array.isArray(obj)) { obj[unwrap(idx)] = v; return; }
      if (obj instanceof Map) { obj.set(idx, v); return; }
      throw new PyError('İndex ile atama yapılamaz', line);
    }
    throw new PyError('Geçersiz atama hedefi', line);
  }

  eval(e: Expr, env: Env): Val {
    switch (e.k) {
      case 'num': return e.f ? new PyFloat(e.v) : e.v;
      case 'str': return e.v;
      case 'bool': return e.v;
      case 'none': return null;
      case 'name': {
        const v = env.get(e.v);
        if (v === undefined) throw new Error(`"${e.v}" tanımlı değil`);
        return v;
      }
      case 'fstr': return this.evalFString(e.v, env);
      case 'list': return e.items.map((x) => this.eval(x, env));
      case 'dict': {
        const m = new Map();
        for (const [k, val] of e.pairs) m.set(this.eval(k, env), this.eval(val, env));
        return m;
      }
      case 'set': return new Set(e.items.map((x) => this.eval(x, env)));
      case 'lambda': return new PyFunc(e.params, e.params.map(() => undefined), [{ k: 'return', e: e.body, line: 0 }], env, '<lambda>');
      case 'comp': {
        const iter = toIterable(this.eval(e.iter, env), 0);
        const out: Val[] = [];
        const child = new Env(env);
        for (const item of iter) {
          child.set(e.var, item);
          if (e.cond && !truthy(this.eval(e.cond, child))) continue;
          out.push(this.eval(e.expr, child));
        }
        return out;
      }
      case 'un': {
        const v = this.eval(e.e, env);
        if (e.op === 'not') return !truthy(v);
        if (e.op === '-') return v instanceof PyFloat ? new PyFloat(-v.v) : -unwrap(v);
        return v;
      }
      case 'bin': {
        if (e.op === 'and') { const l = this.eval(e.l, env); return truthy(l) ? this.eval(e.r, env) : l; }
        if (e.op === 'or') { const l = this.eval(e.l, env); return truthy(l) ? l : this.eval(e.r, env); }
        const l = this.eval(e.l, env); const r = this.eval(e.r, env);
        return this.binOp(e.op, l, r, 0);
      }
      case 'call': {
        const fn = this.eval(e.fn, env);
        const args = e.args.map((a) => this.eval(a, env));
        if (e.kwargs.length) {
          const kw: any = { __kwargs: true };
          for (const [n, ex] of e.kwargs) kw[n] = this.eval(ex, env);
          args.push(kw);
        }
        return callValue(fn, args, this);
      }
      case 'attr': {
        const obj = this.eval(e.obj, env);
        return this.getAttr(obj, e.name);
      }
      case 'index': {
        const obj = this.eval(e.obj, env);
        const idx = this.eval(e.idx, env);
        return this.getIndex(obj, idx);
      }
      case 'slice': {
        const obj = this.eval(e.obj, env);
        const a = e.a ? unwrap(this.eval(e.a, env)) : undefined;
        const b = e.b ? unwrap(this.eval(e.b, env)) : undefined;
        const c = e.c ? unwrap(this.eval(e.c, env)) : undefined;
        return sliceVal(obj, a, b, c);
      }
    }
  }

  evalFString(raw: string, env: Env): string {
    let out = '';
    let i = 0;
    while (i < raw.length) {
      if (raw[i] === '{') {
        if (raw[i + 1] === '{') { out += '{'; i += 2; continue; }
        let depth = 1; let j = i + 1;
        while (j < raw.length && depth > 0) { if (raw[j] === '{') depth++; if (raw[j] === '}') depth--; j++; }
        const inner = raw.slice(i + 1, j - 1);
        const val = this.eval(parseExprStr(inner, 0), env);
        out += pyStr(val);
        i = j;
      } else { out += raw[i]; i++; }
    }
    return out;
  }

  getAttr(obj: Val, name: string): Val {
    if (obj instanceof PyModule) {
      const v = obj.attrs.get(name);
      if (v !== undefined) return v;
      throw new Error(`math modülünde "${name}" yok`);
    }
    if (obj instanceof PyInst) {
      if (obj.attrs.has(name)) return obj.attrs.get(name);
      let cls: PyClass | null = obj.cls;
      while (cls) {
        const m = cls.methods.get(name);
        if (m) return new PyBuiltin((...a: any[]) => callValue(m, [obj, ...a], this), name);
        cls = cls.parent;
      }
      throw new Error(`"${obj.cls.name}" nesnesinde "${name}" yok`);
    }
    if (obj instanceof PyClass) {
      let cls: PyClass | null = obj;
      while (cls) {
        const m = cls.methods.get(name);
        if (m) return m;
        cls = cls.parent;
      }
      throw new Error(`"${obj.name}" sınıfında "${name}" yok`);
    }
    if (typeof obj === 'string') return strMethod(obj, name);
    if (Array.isArray(obj)) return listMethod(obj, name, this);
    if (obj instanceof Map) return dictMethod(obj, name);
    if (obj instanceof Set) return setMethod(obj, name);
    throw new Error(`"${pyStr(obj)}" nesnesinin "${name}" özelliği yok`);
  }

  getIndex(obj: Val, idx: Val): Val {
    if (Array.isArray(obj) || obj instanceof PyTuple) {
      const arr = Array.isArray(obj) ? obj : obj.items;
      const i = unwrap(idx);
      const j = i < 0 ? arr.length + i : i;
      if (j < 0 || j >= arr.length) throw new Error('Liste indeksi aralık dışında');
      return arr[j];
    }
    if (typeof obj === 'string') {
      const i = unwrap(idx);
      const j = i < 0 ? obj.length + i : i;
      if (j < 0 || j >= obj.length) throw new Error('Metin indeksi aralık dışında');
      return obj[j];
    }
    if (obj instanceof Map) {
      if (!obj.has(idx)) throw new Error(`Anahtar bulunamadı: ${pyRepr(idx)}`);
      return obj.get(idx);
    }
    throw new Error('İndex ile erişilemez');
  }

  binOp(op: string, l: Val, r: Val, line: number): Val {
    switch (op) {
      case '+': {
        if (typeof l === 'string' && typeof r === 'string') return l + r;
        if (typeof l === 'string' || typeof r === 'string') throw new PyError('Metin ile sayı toplanamaz', line);
        if (Array.isArray(l) && Array.isArray(r)) return [...l, ...r];
        if (isNum(l) && isNum(r)) return numResult(l, r, unwrap(l) + unwrap(r));
        throw new PyError('Toplanamaz', line);
      }
      case '-': return numResult(l, r, unwrap(l) - unwrap(r));
      case '*': {
        if (typeof l === 'string' && isNum(r)) return l.repeat(unwrap(r));
        if (isNum(l) && typeof r === 'string') return r.repeat(unwrap(l));
        if (Array.isArray(l) && isNum(r)) return Array(unwrap(r)).fill(null).flatMap(() => l);
        if (isNum(l) && Array.isArray(r)) return Array(unwrap(l)).fill(null).flatMap(() => r);
        return numResult(l, r, unwrap(l) * unwrap(r));
      }
      case '/': {
        const d = unwrap(r);
        if (d === 0) throw new PyError('Sıfıra bölünemez!', line);
        return new PyFloat(unwrap(l) / d);
      }
      case '//': {
        const d = unwrap(r);
        if (d === 0) throw new PyError('Sıfıra bölünemez!', line);
        return numResult(l, r, Math.floor(unwrap(l) / d));
      }
      case '%': {
        const d = unwrap(r);
        if (d === 0) throw new PyError('Sıfıra bölünemez!', line);
        const a = unwrap(l);
        return numResult(l, r, ((a % d) + d) % d);
      }
      case '**': return numResult(l, r, Math.pow(unwrap(l), unwrap(r)));
      case '==': return eqVals(l, r);
      case '!=': return !eqVals(l, r);
      case '<': return cmpVals(l, r) < 0;
      case '<=': return cmpVals(l, r) <= 0;
      case '>': return cmpVals(l, r) > 0;
      case '>=': return cmpVals(l, r) >= 0;
      case 'in': return containsVal(r, l);
      case 'not in': return !containsVal(r, l);
    }
    throw new PyError(`Bilinmeyen işlem: ${op}`, line);
  }
}

function numResult(l: Val, r: Val, v: number): Val {
  return (l instanceof PyFloat || r instanceof PyFloat) ? new PyFloat(v) : v;
}
function eqVals(a: Val, b: Val): boolean {
  if (isNum(a) && isNum(b)) return unwrap(a) === unwrap(b);
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => eqVals(x, b[i]));
  if (a instanceof PyTuple && b instanceof PyTuple) return a.items.length === b.items.length && a.items.every((x, i) => eqVals(x, b.items[i]));
  return a === b;
}
function cmpVals(a: Val, b: Val): number {
  if (isNum(a) && isNum(b)) return unwrap(a) - unwrap(b);
  if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : a > b ? 1 : 0;
  throw new Error('Karşılaştırılamaz');
}
function containsVal(container: Val, item: Val): boolean {
  if (Array.isArray(container)) return container.some((x) => eqVals(x, item));
  if (container instanceof PyTuple) return container.items.some((x) => eqVals(x, item));
  if (typeof container === 'string') return container.includes(pyStr(item));
  if (container instanceof Map) return container.has(item);
  if (container instanceof Set) return container.has(item);
  return false;
}
function toIterable(v: Val, line: number): Val[] {
  if (Array.isArray(v)) return v;
  if (v instanceof PyTuple) return v.items;
  if (typeof v === 'string') return v.split('');
  if (v instanceof Map) return [...v.keys()];
  if (v instanceof Set) return [...v];
  throw new PyError('Döngüde gezilemez', line);
}
function sliceVal(obj: Val, a?: number, b?: number, c?: number): Val {
  const step = c ?? 1;
  const doSlice = (arr: any[]) => {
    const len = arr.length;
    const start = a === undefined ? (step < 0 ? len - 1 : 0) : (a < 0 ? Math.max(len + a, 0) : Math.min(a, len));
    const end = b === undefined ? (step < 0 ? -1 : len) : (b < 0 ? len + b : Math.min(b, len));
    const out: any[] = [];
    if (step > 0) for (let i = start; i < end; i += step) out.push(arr[i]);
    else for (let i = start; i > end; i += step) out.push(arr[i]);
    return out;
  };
  if (Array.isArray(obj)) return doSlice(obj);
  if (obj instanceof PyTuple) return new PyTuple(doSlice(obj.items));
  if (typeof obj === 'string') return doSlice(obj.split('')).join('');
  throw new Error('Dilimlenemez');
}

function callValue(fn: Val, args: Val[], interp: Interpreter): Val {
  if (fn instanceof PyBuiltin) return fn.fn(...args);
  if (fn instanceof PyFunc) {
    const env = new Env(fn.env);
    fn.params.forEach((p, i) => {
      let v = args[i];
      if (v === undefined) {
        const d = fn.defaults[i];
        if (d && (d as any).__expr) v = interp.eval((d as any).__expr, fn.env);
        else v = null;
      }
      env.set(p, v);
    });
    try { interp.execBlock(fn.body, env); }
    catch (e) { if (e instanceof ReturnEx) return e.v; throw e; }
    return null;
  }
  if (fn instanceof PyClass) {
    const inst = new PyInst(fn, new Map());
    let cls: PyClass | null = fn;
    let init: any = null;
    while (cls && !init) { init = cls.methods.get('__init__'); cls = cls.parent; }
    if (init) callValue(init, [inst, ...args], interp);
    return inst;
  }
  throw new Error('Çağrılabilir değil');
}

// ---------- metotlar ----------
function strMethod(s: string, name: string): Val {
  const B = (fn: (...a: any[]) => any) => new PyBuiltin(fn, name);
  switch (name) {
    case 'upper': return B(() => s.toUpperCase());
    case 'lower': return B(() => s.toLowerCase());
    case 'strip': return B(() => s.trim());
    case 'split': return B((sep?: string) => (sep ? s.split(sep) : s.trim().split(/\s+/)));
    case 'join': return B((arr: Val[]) => arr.map(pyStr).join(s));
    case 'replace': return B((a: string, b: string) => s.split(a).join(b));
    case 'startswith': return B((p: string) => s.startsWith(p));
    case 'endswith': return B((p: string) => s.endsWith(p));
    case 'title': return B(() => s.replace(/\b\w/g, (c) => c.toUpperCase()));
    case 'capitalize': return B(() => s.charAt(0).toUpperCase() + s.slice(1));
    case 'count': return B((p: string) => s.split(p).length - 1);
    case 'find': return B((p: string) => s.indexOf(p));
    default: throw new Error(`Metnin "${name}" metodu yok`);
  }
}
function listMethod(arr: Val[], name: string, interp: Interpreter): Val {
  const B = (fn: (...a: any[]) => any) => new PyBuiltin(fn, name);
  switch (name) {
    case 'append': return B((v: Val) => { arr.push(v); return null; });
    case 'pop': return B((i?: number) => arr.splice(i === undefined ? -1 : unwrap(i), 1)[0] ?? null);
    case 'sort': return B((...rest: any[]) => {
      const kw = rest.find((r) => r && r.__kwargs);
      arr.sort((a, b) => { const d = cmpVals(kw?.key ? callValue(kw.key, [a], interp) : a, kw?.key ? callValue(kw.key, [b], interp) : b); return kw?.reverse ? -d : d; });
      return null;
    });
    case 'reverse': return B(() => { arr.reverse(); return null; });
    case 'index': return B((v: Val) => arr.findIndex((x) => eqVals(x, v)));
    case 'count': return B((v: Val) => arr.filter((x) => eqVals(x, v)).length);
    case 'insert': return B((i: number, v: Val) => { arr.splice(unwrap(i), 0, v); return null; });
    case 'extend': return B((v: Val[]) => { arr.push(...v); return null; });
    case 'remove': return B((v: Val) => { const i = arr.findIndex((x) => eqVals(x, v)); if (i >= 0) arr.splice(i, 1); return null; });
    case 'copy': return B(() => [...arr]);
    default: throw new Error(`Listeninin "${name}" metodu yok`);
  }
}
function dictMethod(m: Map<Val, Val>, name: string): Val {
  const B = (fn: (...a: any[]) => any) => new PyBuiltin(fn, name);
  switch (name) {
    case 'get': return B((k: Val, d?: Val) => (m.has(k) ? m.get(k) : d ?? null));
    case 'keys': return B(() => [...m.keys()]);
    case 'values': return B(() => [...m.values()]);
    case 'items': return B(() => [...m.entries()].map(([k, v]) => [k, v]));
    case 'update': return B((other: Map<Val, Val>) => { other.forEach((v, k) => m.set(k, v)); return null; });
    default: throw new Error(`Sözlüğün "${name}" metodu yok`);
  }
}
function setMethod(s: Set<Val>, name: string): Val {
  const B = (fn: (...a: any[]) => any) => new PyBuiltin(fn, name);
  switch (name) {
    case 'add': return B((v: Val) => { s.add(v); return null; });
    case 'union': return B((other: Set<Val>) => new Set([...s, ...other]));
    case 'intersection': return B((other: Set<Val>) => new Set([...s].filter((x) => other.has(x))));
    default: throw new Error(`Kümenin "${name}" metodu yok`);
  }
}

export function runPython(code: string, level: LevelSpec | null = null): RunResult {
  return new Interpreter(level).run(code);
}
