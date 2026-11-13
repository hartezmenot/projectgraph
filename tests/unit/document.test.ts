import { describe, expect, it } from 'vitest';
import { decodeBytes, parseEnvelope, serializeDocument } from '../../src/document/envelope';
import { loadDocumentBytes, loadDocumentText } from '../../src/document/load';
import { parseStrictJson } from '../../src/domain/json';
import { END_MARKER, START_MARKER } from '../../src/domain/types';
import { leaf, project, sampleText, text } from './fixtures';

const enc = (s: string) => new TextEncoder().encode(s);

describe('strict JSON', () => {
  it('rejects duplicate keys at any depth', () => {
    expect(() => parseStrictJson('{"a":1,"a":2}')).toThrow(/Duplicate key "a"/);
    expect(() => parseStrictJson('{"a":{"b":1,"b":1}}')).toThrow(/Duplicate key "b"/);
  });
  it('rejects comments, trailing commas, and non-JSON numbers', () => {
    expect(() => parseStrictJson('{"a":1 // c\n}')).toThrow();
    expect(() => parseStrictJson('{"a":1,}')).toThrow(/Trailing comma/);
    expect(() => parseStrictJson('[1,]')).toThrow(/Trailing comma/);
    expect(() => parseStrictJson('{"a":NaN}')).toThrow();
    expect(() => parseStrictJson('{"a":01}')).toThrow();
    expect(() => parseStrictJson('{"a":.5}')).toThrow();
  });
  it('never mutates prototypes through __proto__ keys', () => {
    const v = parseStrictJson('{"__proto__":{"polluted":true}}') as Record<string, unknown>;
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.getPrototypeOf(v)).toBeNull();
    expect(Object.keys(v)).toEqual(['__proto__']);
  });
  it('decodes unicode escapes and surrogate pairs', () => {
    expect(parseStrictJson('"\\u00e9\\ud83d\\ude00"')).toBe('é😀');
  });
});

describe('envelope', () => {
  it('imports the sample and re-serializes it byte-identically', () => {
    const src = sampleText();
    const r = loadDocumentText(src);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(serializeDocument(r.value.prefix, r.value.suffix, r.value.project)).toBe(src.replace(/^﻿/, ''));
  });

  it('preserves CRLF, BOM-stripped Unicode and emoji narrative exactly (AT03)', () => {
    const prefix = '# Proj ☃ 😀\r\n\r\nNotes with ```code``` and CRLF\r\n\r\n';
    const suffix = '\r\n\r\n## Après\r\nLong notes … ünïcödé\r\n';
    const src = '﻿' + text(project({ nodes: [leaf('login')] }), prefix, suffix);
    const r = loadDocumentBytes(enc(src));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.prefix).toBe(prefix);
    expect(r.value.suffix).toBe(suffix);
    const out1 = serializeDocument(r.value.prefix, r.value.suffix, r.value.project);
    const out2 = serializeDocument(r.value.prefix, r.value.suffix, r.value.project);
    expect(out1).toBe(out2);
    expect(out1).toBe(src.slice(1));
  });

  it('accepts a CRLF managed block', () => {
    const src = text(project()).replace(/\n/g, '\r\n');
    expect(loadDocumentText(src).ok).toBe(true);
  });

  const envelopeCases: [string, string][] = [
    ['missing start', text(project()).replace(START_MARKER, '')],
    ['missing end', text(project()).replace(END_MARKER, '')],
    ['duplicate start', START_MARKER + '\n' + text(project())],
    ['reversed', `${END_MARKER}\n\`\`\`json\n{}\n\`\`\`\n${START_MARKER}\n`],
    ['inline marker', `text ${START_MARKER}\n\`\`\`json\n{}\n\`\`\`\n${END_MARKER}\n`],
    ['indented marker', `  ${START_MARKER}\n\`\`\`json\n{}\n\`\`\`\n${END_MARKER}\n`],
    ['extra fence', `${START_MARKER}\n\`\`\`json\n\`\`\`\n{}\n\`\`\`\n${END_MARKER}\n`],
    ['wrong fence language', `${START_MARKER}\n\`\`\`js\n{}\n\`\`\`\n${END_MARKER}\n`],
    ['marker inside prose twice', text(project()) + `\nSee ${END_MARKER}\n`],
  ];
  for (const [name, src] of envelopeCases) {
    it(`rejects envelope: ${name}`, () => {
      const r = parseEnvelope(src);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.issues[0].code).toBe('envelope');
    });
  }

  it('rejects invalid UTF-8', () => {
    const r = decodeBytes(new Uint8Array([0x23, 0xff, 0xfe, 0x0a]));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues[0].code).toBe('encoding');
  });

  it('rejects files over 2 MiB without truncating', () => {
    const big = new Uint8Array(2_097_153).fill(0x20);
    const r = loadDocumentBytes(big);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues[0].code).toBe('size');
  });

  it('reports JSON errors with a line number', () => {
    const src = `# x\n${START_MARKER}\n\`\`\`json\n{"a":1,}\n\`\`\`\n${END_MARKER}\n`;
    const r = loadDocumentText(src);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.issues[0].code).toBe('json');
      expect(r.issues[0].line).toBe(4);
    }
  });
});
