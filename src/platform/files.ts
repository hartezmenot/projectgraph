// Browser-only I/O. Explicit user-chosen files in, Blob downloads out.
// Nothing here writes to the user's project folder or uses browser storage.

export async function readFileBytes(file: File): Promise<Uint8Array> {
  const buf = await file.arrayBuffer();
  return new Uint8Array(buf);
}

export type DownloadOutcome = { ok: true } | { ok: false; error: string };

export function downloadText(filename: string, text: string, mime = 'text/markdown;charset=utf-8'): DownloadOutcome {
  try {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Give the browser time to consume the URL before releasing it.
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export function installUnloadWarning(shouldWarn: () => boolean): () => void {
  const handler = (ev: BeforeUnloadEvent) => {
    if (!shouldWarn()) return;
    ev.preventDefault();
    // Legacy browsers need returnValue set; modern browsers show their own text.
    ev.returnValue = '';
  };
  window.addEventListener('beforeunload', handler);
  return () => window.removeEventListener('beforeunload', handler);
}
