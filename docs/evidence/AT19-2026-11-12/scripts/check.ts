import { readFileSync } from 'node:fs';
import { loadDocumentText } from '/E:/ProjectGraph/projectgraph-v0.1-spec-pack/src/document/load';
for (const f of process.argv.slice(2)) {
  const r = loadDocumentText(readFileSync(f, 'utf8'));
  console.log(f.split(/[\/]/).slice(-2).join('/'), r.ok ? `VALID rev ${r.value.project.revision} nodes ${r.value.project.nodes.length}` : 'INVALID ' + JSON.stringify(r.issues, null, 1));
}
