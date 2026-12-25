/**
 * Безопасный разбор и вычисление арифметических выражений.
 *
 * Полная замена Function()/eval: выражение разбирается рекурсивным спуском
 * (tokenizer + Pratt-парсер). Поддерживаются числа, скобки, + - * / % ^
 * и унарный минус. Логика ядра и юзер-ввод сюда не попадают.
 * test
 */
const OPS = { '+': 1, '-': 1, '*': 2, '/': 2, '%': 2, '^': 3 };

function tokenize(input) {
  const tokens = [];
  let i = 0;
  const s = String(input).replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '.');
  while (i < s.length) {
    const c = s[i];
    if (c === ' ' || c === '\t') { i++; continue; }
    if (/[0-9.]/.test(c)) {
      let num = '';
      while (i < s.length && /[0-9.]/.test(s[i])) { num += s[i++]; }
      if ((num.match(/\./g) || []).length > 1) throw new Error('bad number');
      tokens.push({ t: 'num', v: parseFloat(num) });
      continue;
    }
    if (c in OPS) { tokens.push({ t: 'op', v: c }); i++; continue; }
    if (c === '(') { tokens.push({ t: 'lparen' }); i++; continue; }
    if (c === ')') { tokens.push({ t: 'rparen' }); i++; continue; }
    throw new Error('unexpected ' + c);
  }
  return tokens;
}

function parse(tokens) {
  let pos = 0;
  const peek = () => tokens[pos];
  const eat = (t) => {
    const tok = tokens[pos];
    if (!tok || tok.t !== t) throw new Error('expected ' + t);
    pos++;
    return tok;
  };

  function parseExpr() { return parseTerm(); }

  function parseTerm() {
    let left = parseFactor();
    while (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
      const op = tokens[pos++].v;
      const right = parseFactor();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseFactor() {
    let left = parsePower();
    while (peek() && peek().t === 'op' && (peek().v === '*' || peek().v === '/' || peek().v === '%')) {
      const op = tokens[pos++].v;
      const right = parsePower();
      if (op === '*') left = left * right;
      else if (op === '/') {
        if (right === 0) throw new Error('div by zero');
        left = left / right;
      } else {
        if (right === 0) throw new Error('mod by zero');
        left = left % right;
      }
    }
    return left;
  }

  function parsePower() {
    const base = parseUnary();
    if (peek() && peek().t === 'op' && peek().v === '^') {
      pos++;
      return base ** parsePower();
    }
    return base;
  }

  function parseUnary() {
    if (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
      const op = tokens[pos++].v;
      const v = parseUnary();
      return op === '-' ? -v : v;
    }
    return parseAtom();
  }

  function parseAtom() {
    const tok = peek();
    if (!tok) throw new Error('unexpected end');
    if (tok.t === 'num') { pos++; return tok.v; }
    if (tok.t === 'lparen') {
      pos++;
      const v = parseExpr();
      eat('rparen');
      return v;
    }
    throw new Error('unexpected token');
  }

  const result = parseExpr();
  if (pos !== tokens.length) throw new Error('trailing input');
  return result;
}

/**
 * Вычисляет арифметическое выражение безопасно.
 * Возвращает { ok: boolean, value?: number, error?: string }.
 */
export function evaluateExpression(input) {
  try {
    const tokens = tokenize(input);
    if (!tokens.length) return { ok: false, error: 'empty' };
    const value = parse(tokens);
    if (!isFinite(value)) return { ok: false, error: 'not finite' };
    return { ok: true, value: Math.round(value * 1e6) / 1e6 };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}