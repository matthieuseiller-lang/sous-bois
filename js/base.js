// Le carnet vit sur le téléphone, dans IndexedDB : sorties, photos et coins. Rien n'est envoyé en ligne.

let ouverture;
function ouvrir() {
  return ouverture ??= new Promise((ok, non) => {
    const r = indexedDB.open('sousbois', 1);
    r.onupgradeneeded = () => { const b = r.result; b.createObjectStore('sorties', { keyPath: 'id' }); b.createObjectStore('photos', { keyPath: 'id' }).createIndex('sortie', 'sortie'); b.createObjectStore('coins', { keyPath: 'id' }); b.createObjectStore('divers', { keyPath: 'id' }); };
    r.onsuccess = () => { r.result.onclose = () => { ouverture = null; }; ok(r.result); }; r.onerror = () => { ouverture = null; non(r.error); };
  });
}
async function faire(table, mode, action, encore = true) {
  const b = await ouvrir();
  try { return await new Promise((ok, non) => { const t = b.transaction(table, mode), r = action(t.objectStore(table)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => non(t.error); }); }
  catch (e) { // l'iPhone coupe parfois la base quand l'app a dormi : on la rouvre une fois
    if (!encore || !['InvalidStateError', 'UnknownError'].includes(e?.name)) throw e;
    ouverture = null; return faire(table, mode, action, false);
  }
}
export const tout = table => faire(table, 'readonly', t => t.getAll());
export const lire = (table, id) => faire(table, 'readonly', t => t.get(id));
export const ecrire = (table, objet) => faire(table, 'readwrite', t => t.put(objet)).then(() => objet);
export const effacer = (table, id) => faire(table, 'readwrite', t => t.delete(id));
export const photosDe = sortie => faire('photos', 'readonly', t => t.index('sortie').getAll(sortie));
export async function effacerSortie(id) { for (const p of await photosDe(id)) await effacer('photos', p.id); await effacer('sorties', id); }
export const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
/** Demande au navigateur de ne pas effacer le carnet pour faire de la place. */
export const proteger = () => navigator.storage?.persist?.().catch(() => false);
