/* The one place that decides what a public view may show.
   Used by the public snapshot, ?mode=public reads and the public live feed. */
const PRIVATE_FIELDS = {
  rsvps: ['email', 'phone', 'contact'],
  archive: ['speakerName', 'notes'],
  venues: ['note'], // team notes; archiving also copies session notes here
};
const HIDDEN_COLLECTIONS = new Set(['speakers', 'activity']);

export function isHiddenCollection(col) {
  return HIDDEN_COLLECTIONS.has(col);
}

export function toPublicDoc(col, doc) {
  if (!doc || typeof doc !== 'object') return doc;
  const copy = JSON.parse(JSON.stringify(doc));
  for (const field of PRIVATE_FIELDS[col] || []) delete copy[field];
  return copy;
}

export function toPublicDocs(col, docs) {
  if (isHiddenCollection(col)) return {};
  if (Array.isArray(docs)) return docs.map((doc) => toPublicDoc(col, doc));
  return Object.fromEntries(Object.entries(docs || {}).map(([id, doc]) => [id, toPublicDoc(col, doc)]));
}

export function toPublicCollections(collections) {
  return Object.fromEntries(
    Object.entries(collections || {}).map(([col, docs]) => [col, toPublicDocs(col, docs)])
  );
}
