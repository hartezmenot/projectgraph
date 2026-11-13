// Strict RFC 8259 JSON parser that rejects duplicate object keys at any depth,
// comments, trailing commas, and non-JSON numbers. Objects are created with a
// null prototype so keys like "__proto__" can never mutate prototypes.

export type JsonValue = null | boolean | number | string | JsonValue[] | JsonObject;
export interface JsonObject {
  [key: string]: JsonValue;
}

export class JsonParseError extends Error {
  constructor(
    message: string,
    public readonly line: number,
    public readonly column: number,
  ) {
    super(`${message} (line ${line}, column ${column})`);
    this.name = 'JsonParseError';
  }
}

export function parseStrictJson(text: string, lineOffset = 0): JsonValue {
  let i = 0;
  const n = text.length;

  function fail(message: string, at: number = i): never {
    let line = 1;
    let col = 1;
    for (let k = 0; k < at && k < n; k++) {
      if (text.charCodeAt(k) === 10) {
        line++;
        col = 1;
      } else {
        col++;
      }
    }
    throw new JsonParseError(message, line + lineOffset, col);
  }

  function ws(): void {
    while (i < n) {
      const c = text.charCodeAt(i);
      if (c === 0x20 || c === 0x09 || c === 0x0a || c === 0x0d) i++;
      else break;
    }
  }

  function value(depth: number): JsonValue {
    if (depth > 64) fail('JSON nesting is too deep');
    ws();
    if (i >= n) fail('Unexpected end of JSON');
    const c = text[i];
    if (c === '{') return object(depth);
    if (c === '[') return array(depth);
    if (c === '"') return string();
    if (c === 't') return literal('true', true);
    if (c === 'f') return literal('false', false);
    if (c === 'n') return literal('null', null);
    if (c === '-' || (c >= '0' && c <= '9')) return number();
    if (c === '/') fail('Comments are not allowed in JSON');
    return fail(`Unexpected character '${c}'`);
  }

  function literal<T extends JsonValue>(word: string, v: T): T {
    if (text.startsWith(word, i)) {
      i += word.length;
      return v;
    }
    return fail('Invalid literal');
  }

  function number(): number {
    const start = i;
    if (text[i] === '-') i++;
    if (text[i] === '0') {
      i++;
    } else if (text[i] >= '1' && text[i] <= '9') {
      while (i < n && text[i] >= '0' && text[i] <= '9') i++;
    } else {
      fail('Invalid number', start);
    }
    if (text[i] === '.') {
      i++;
      if (!(text[i] >= '0' && text[i] <= '9')) fail('Invalid number fraction', start);
      while (i < n && text[i] >= '0' && text[i] <= '9') i++;
    }
    if (text[i] === 'e' || text[i] === 'E') {
      i++;
      if (text[i] === '+' || text[i] === '-') i++;
      if (!(text[i] >= '0' && text[i] <= '9')) fail('Invalid number exponent', start);
      while (i < n && text[i] >= '0' && text[i] <= '9') i++;
    }
    const v = Number(text.slice(start, i));
    if (!Number.isFinite(v)) fail('Number out of range', start);
    return v;
  }

  function string(): string {
    const start = i;
    i++; // opening quote
    let out = '';
    while (true) {
      if (i >= n) fail('Unterminated string', start);
      const ch = text[i];
      const code = text.charCodeAt(i);
      if (ch === '"') {
        i++;
        return out;
      }
      if (code < 0x20) fail('Control character in string');
      if (ch === '\\') {
        const e = text[i + 1];
        i += 2;
        switch (e) {
          case '"': out += '"'; break;
          case '\\': out += '\\'; break;
          case '/': out += '/'; break;
          case 'b': out += '\b'; break;
          case 'f': out += '\f'; break;
          case 'n': out += '\n'; break;
          case 'r': out += '\r'; break;
          case 't': out += '\t'; break;
          case 'u': {
            const hex = text.slice(i, i + 4);
            if (!/^[0-9a-fA-F]{4}$/.test(hex)) fail('Invalid unicode escape', i - 2);
            out += String.fromCharCode(parseInt(hex, 16));
            i += 4;
            break;
          }
          default:
            fail('Invalid escape sequence', i - 2);
        }
        continue;
      }
      out += ch;
      i++;
    }
  }

  function array(depth: number): JsonValue[] {
    i++; // [
    const out: JsonValue[] = [];
    ws();
    if (text[i] === ']') {
      i++;
      return out;
    }
    while (true) {
      out.push(value(depth + 1));
      ws();
      if (text[i] === ',') {
        i++;
        ws();
        if (text[i] === ']') fail('Trailing comma in array');
        continue;
      }
      if (text[i] === ']') {
        i++;
        return out;
      }
      fail("Expected ',' or ']' in array");
    }
  }

  function object(depth: number): JsonObject {
    i++; // {
    const out = Object.create(null) as JsonObject;
    const seen = new Set<string>();
    ws();
    if (text[i] === '}') {
      i++;
      return out;
    }
    while (true) {
      ws();
      if (text[i] !== '"') fail('Expected a double-quoted property name');
      const keyAt = i;
      const key = string();
      if (seen.has(key)) fail(`Duplicate key "${key}"`, keyAt);
      seen.add(key);
      ws();
      if (text[i] !== ':') fail("Expected ':' after property name");
      i++;
      out[key] = value(depth + 1);
      ws();
      if (text[i] === ',') {
        i++;
        ws();
        if (text[i] === '}') fail('Trailing comma in object');
        continue;
      }
      if (text[i] === '}') {
        i++;
        return out;
      }
      fail("Expected ',' or '}' in object");
    }
  }

  const result = value(0);
  ws();
  if (i < n) fail('Unexpected text after JSON value');
  return result;
}

export function isJsonObject(v: unknown): v is JsonObject {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
