// Le carnet vit sur le téléphone, dans IndexedDB : sorties, photos et coins. Rien n'est envoyé en ligne.

let ouverture;
function ouvrir() {
  return ouverture ??= new Promise((ok, non) => {
    const r = indexedDB.open('sousbois', 1);
    r.onupgradeneeded = () => { const b = r.result; b.createObjectStore('sorties', { keyPath: 'id' }); b.createObjectStore('photos', { keyPath: 'id' }).createIndex('sortie', 'sortie'); b.createObjectStore('coins', { keyPath: 'id' }); b.createObjectStore('divers', { keyPath: 'id' }); };
    r.onsuccess = () => ok(r.result); r.onerror = () => { ouverture = null; non(r.error); };
  });
}
async function faire(table, mode, action) {
  const b = await ouvrir();
  return new Promise((ok, non) => { const t = b.transaction(table, mode), r = action(t.objectStore(table)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => non(t.error); });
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
