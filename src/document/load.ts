import { validateProjectJson } from '../domain/validate';
import type { ProjectDocument } from '../domain/types';
import { decodeBytes, parseEnvelope, type Result } from './envelope';

/** bytes → validated ProjectDocument. Pure: never touches application state. */
export function loadDocumentBytes(bytes: Uint8Array): Result<ProjectDocument> {
  const text = decodeBytes(bytes);
  if (!text.ok) return text;
  return loadDocumentText(text.value);
}

export function loadDocumentText(text: string): Result<ProjectDocument> {
  const env = parseEnvelope(text);
  if (!env.ok) return env;
  const project = validateProjectJson(env.value.json);
  if (!project.ok) return project;
  return { ok: true, value: { prefix: env.value.prefix, suffix: env.value.suffix, project: project.value } };
}
