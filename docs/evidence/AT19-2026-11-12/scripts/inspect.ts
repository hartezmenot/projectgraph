import { readFileSync } from 'node:fs';
import { loadDocumentText } from '/E:/ProjectGraph/projectgraph-v0.1-spec-pack/src/document/load';
import { deriveStatuses } from '/E:/ProjectGraph/projectgraph-v0.1-spec-pack/src/domain/status';
const r = loadDocumentText(readFileSync(process.argv[2], 'utf8'));
if (!r.ok) { console.log('INVALID', JSON.stringify(r.issues)); process.exit(1); }
const p = r.value.project; const st = deriveStatuses(p);
console.log(`VALID id=${p.id} rev=${p.revision} sourceRef=${p.sourceRef.slice(0, 7)} nodes=${p.nodes.length} edges=${p.edges.length} evidence=${p.evidence.length} reviews=${p.reviews.length}`);
for (const h of p.history) console.log(`  history ${h.id} by "${h.actor}": ${h.reason}`);
for (const n of p.nodes) console.log(`  ${n.id.padEnd(20)} ${n.kind.padEnd(7)} scope=${n.scope.padEnd(8)} v${n.contentVersion} status=${st.get(n.id)!.display.padEnd(12)} discovery=${n.discovery ?? '-'} conf=${n.confidence ?? '-'} impl=${n.implementation ?? '-'} provenance=${(n.inferenceEvidence?.length ?? 0)}ev/${(n.sourceReferences?.length ?? 0)}refs`);
const verified = p.nodes.filter((n) => st.get(n.id)!.display === 'verified').map((n) => n.id);
console.log('verified nodes:', JSON.stringify(verified));
console.log('leaves missing provenance:', JSON.stringify(p.nodes.filter((n) => n.kind !== 'group' && !(n.inferenceEvidence?.length && n.sourceReferences?.length)).map((n) => n.id)));
