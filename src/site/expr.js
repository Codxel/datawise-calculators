/**
 * Safe arithmetic for the universal search box. No eval: a small
 * recursive-descent parser over a fixed grammar.
 *
 *   expr    := term (('+' | '-') term)*
 *   term    := unary (('*' | '/' | 'of') unary)*
 *   unary   := ('-' | '+') unary | power
 *   power   := postfix ('^' unary)?
 *   postfix := primary ('%' | '!')*
 *   primary := number | constant | func '(' expr ')' | '(' expr ')'
 *
 * Calculator-style percentages: "200 + 15%" is 230, "15% of 200" is 30.
 */

const FUNCS = {
  sqrt: Math.sqrt, abs: Math.abs, round: Math.round, floor: Math.floor, ceil: Math.ceil,
  ln: Math.log, log: Math.log10, exp: Math.exp,
  sin: (d) => Math.sin((d * Math.PI) / 180),
  cos: (d) => Math.cos((d * Math.PI) / 180),
  tan: (d) => Math.tan((d * Math.PI) / 180),
};
const CONSTS = { pi: Math.PI, e: Math.E };

function tokenize(input) {
  const src = input
    .toLowerCase()
    .replace(/×/g, '*')
    .replace(/([\d)])\s*x\s*(?=[\d(.])/g, '$1*')
    .replace(/÷/g, '/')
    .replace(/√/g, 'sqrt')
    .replace(/π/g, 'pi')
    .replace(/\bde\b/g, 'of');
  const tokens = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    const num = /^(\d+(?:[.,]\d+)*(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?/.exec(src.slice(i));
    if (num) {
      let text = num[0];
      // "1,234,567" uses commas as thousands separators; "3,5" is a decimal comma.
      if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(text)) text = text.replace(/,/g, '');
      else if (/^\d+,\d+$/.test(text)) text = text.replace(',', '.');
      else if (text.includes(',')) return null;
      tokens.push({ t: 'num', v: parseFloat(text) });
      i += num[0].length;
      continue;
    }
    const word = /^[a-z]+/.exec(src.slice(i));
    if (word) {
      const w = word[0];
      if (w === 'of') tokens.push({ t: 'op', v: 'of' });
      else if (w in FUNCS) tokens.push({ t: 'fn', v: w });
      else if (w in CONSTS) tokens.push({ t: 'num', v: CONSTS[w] });
      else return null;
      i += w.length;
      continue;
    }
    if ('+-*/^()%!'.includes(c)) { tokens.push({ t: 'op', v: c }); i++; continue; }
    return null;
  }
  return tokens;
}

function factorial(n) {
  if (!Number.isInteger(n) || n < 0 || n > 170) return NaN;
  let r = 1;
  for (let k = 2; k <= n; k++) r *= k;
  return r;
}

/**
 * Evaluates an arithmetic expression. Returns a finite number, or null when
 * the text is not a complete expression (so the caller can treat it as a search).
 */
export function evaluate(input) {
  if (typeof input !== 'string' || !/\d|pi|π/.test(input)) return null;
  const tokens = tokenize(input);
  if (!tokens || tokens.length === 0) return null;
  let pos = 0;
  const peek = () => tokens[pos];
  const isOp = (v) => peek() && peek().t === 'op' && peek().v === v;

  // Values carry a flag so "a + b%" can be read as a percentage of a.
  function expr() {
    let left = term();
    while (isOp('+') || isOp('-')) {
      const op = tokens[pos++].v;
      const right = term();
      const r = right.pct ? left.v * right.v : right.v;
      left = { v: op === '+' ? left.v + r : left.v - r };
    }
    return left;
  }
  function term() {
    let left = unary();
    while (isOp('*') || isOp('/') || isOp('of')) {
      const op = tokens[pos++].v;
      const right = unary();
      left = { v: op === '/' ? left.v / right.v : left.v * right.v };
    }
    return left;
  }
  function unary() {
    if (isOp('-')) { pos++; const u = unary(); return { v: -u.v, pct: u.pct }; }
    if (isOp('+')) { pos++; return unary(); }
    return power();
  }
  function power() {
    const base = postfix();
    if (isOp('^')) {
      pos++;
      const exp = unary();
      return { v: base.v ** exp.v };
    }
    return base;
  }
  function postfix() {
    let val = primary();
    while (isOp('%') || isOp('!')) {
      const op = tokens[pos++].v;
      val = op === '%' ? { v: val.v / 100, pct: true } : { v: factorial(val.v) };
    }
    return val;
  }
  function primary() {
    const tok = tokens[pos++];
    if (!tok) throw new Error('end');
    if (tok.t === 'num') return { v: tok.v };
    if (tok.t === 'fn') {
      if (!isOp('(')) throw new Error('fn');
      pos++;
      const inner = expr();
      if (!isOp(')')) throw new Error('paren');
      pos++;
      return { v: FUNCS[tok.v](inner.v) };
    }
    if (tok.v === '(') {
      const inner = expr();
      if (!isOp(')')) throw new Error('paren');
      pos++;
      return inner;
    }
    throw new Error('unexpected');
  }

  try {
    const out = expr();
    if (pos !== tokens.length) return null;
    // A bare number is not a calculation.
    if (tokens.length === 1) return null;
    return Number.isFinite(out.v) ? out.v : null;
  } catch {
    return null;
  }
}

/** Formats a result with up to 10 significant digits, no float noise. */
export function formatResult(value, locale = 'en-US') {
  if (!Number.isFinite(value)) return '';
  const abs = Math.abs(value);
  if (abs !== 0 && (abs >= 1e15 || abs < 1e-6)) return value.toExponential(6);
  return new Intl.NumberFormat(locale, { maximumSignificantDigits: 12 }).format(+value.toPrecision(12));
}
