import { empujarEstado } from './servidor.js';

export function readStatus(bookId, sektionId) {
  try {
    const raw = window.localStorage.getItem(`flashcards:${bookId}:${sektionId}:status`);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function writeStatus(bookId, sektionId, cambios) {
  if (!cambios || Object.keys(cambios).length === 0) return;
  const clave = `flashcards:${bookId}:${sektionId}:status`;
  try {
    const actual = readStatus(bookId, sektionId);
    window.localStorage.setItem(clave, JSON.stringify({ ...actual, ...cambios }));
    empujarEstado(bookId, sektionId, cambios);
  } catch (error) {
    console.warn(`[progress] failed to write "${clave}":`, error);
  }
}

export function getSektionStats(bookId, sektion) {
  const status = readStatus(bookId, sektion.sektionId);
  let understood = 0;
  let notUnderstood = 0;
  for (const card of sektion.cards) {
    if (status[card.id] === 'understood') understood++;
    else if (status[card.id] === 'not_understood') notUnderstood++;
  }
  return {
    understood,
    notUnderstood,
    pending: sektion.cards.length - understood - notUnderstood,
    total: sektion.cards.length
  };
}

export function getBookStats(book) {
  const agg = { understood: 0, notUnderstood: 0, pending: 0, total: 0 };
  for (const sektion of book.sektionen) {
    const s = getSektionStats(book.bookId, sektion);
    agg.understood += s.understood;
    agg.notUnderstood += s.notUnderstood;
    agg.pending += s.pending;
    agg.total += s.total;
  }
  return agg;
}
