import { useMemo, useState } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import {
  BATCH_SIZE,
  buildBatches,
  buildCardsPrompt,
  buildRulesPrompt,
  parseResults
} from '../utils/aiExchange.js';

const MODOS = [
  { id: 'batch', etiqueta: `Tanda de ${BATCH_SIZE}` },
  { id: 'not_understood', etiqueta: 'No entendidas' },
  { id: 'pending', etiqueta: 'Pendientes' },
  { id: 'all', etiqueta: 'Todas' }
];

export default function DeckExchange({
  storageKey,
  cards = [],
  status = {},
  currentCardId,
  fixedSelection = null,
  sektionTitle,
  language,
  onApply
}) {
  const [abierto, setAbierto] = useState(false);
  const [modo, setModo] = useLocalStorage(`${storageKey}:ai:modo`, 'batch');
  const [tandaManual, setTandaManual] = useState(null);
  const [pegado, setPegado] = useState('');
  const [aviso, setAviso] = useState('');
  const [copiado, setCopiado] = useState('');
  const [resumen, setResumen] = useState(null);

  // Las tandas sólo recorren lo que aún no has dominado: pendientes y falladas.
  const sinDominar = useMemo(
    () => cards.filter((c) => status[c.id] !== 'understood'),
    [cards, status]
  );
  const tandas = useMemo(() => buildBatches(sinDominar, BATCH_SIZE), [sinDominar]);

  // Por defecto, la tanda que contiene la tarjeta en la que vas (o la siguiente sin dominar).
  const tandaAuto = useMemo(() => {
    if (!currentCardId || sinDominar.length === 0) return 0;
    let indice = sinDominar.findIndex((c) => c.id === currentCardId);
    if (indice < 0) {
      const posicion = cards.findIndex((c) => c.id === currentCardId);
      const siguiente = cards
        .slice(Math.max(posicion, 0))
        .find((c) => status[c.id] !== 'understood');
      indice = siguiente ? sinDominar.findIndex((c) => c.id === siguiente.id) : 0;
    }
    return Math.floor(Math.max(indice, 0) / BATCH_SIZE);
  }, [currentCardId, sinDominar, cards, status]);

  const tandaSegura = Math.min(
    Math.max(tandaManual ?? tandaAuto, 0),
    Math.max(tandas.length - 1, 0)
  );

  const seleccion = useMemo(() => {
    if (fixedSelection) return fixedSelection;
    if (modo === 'all') return cards;
    if (modo === 'not_understood') return cards.filter((c) => status[c.id] === 'not_understood');
    if (modo === 'pending') return cards.filter((c) => !status[c.id]);
    return tandas[tandaSegura] ?? [];
  }, [fixedSelection, modo, cards, status, tandas, tandaSegura]);

  const conteos = useMemo(
    () => ({
      all: cards.length,
      not_understood: cards.filter((c) => status[c.id] === 'not_understood').length,
      pending: cards.filter((c) => !status[c.id]).length,
      batch: seleccion.length
    }),
    [cards, status, seleccion.length]
  );

  async function copiar(tipo) {
    if (tipo === 'cards' && seleccion.length === 0) {
      setAviso('No hay tarjetas en esta selección.');
      return;
    }
    const texto =
      tipo === 'rules'
        ? buildRulesPrompt(language)
        : buildCardsPrompt({
            cards: seleccion,
            sektionTitle,
            language,
            batchLabel:
              !fixedSelection && modo === 'batch'
                ? `Tanda ${tandaSegura + 1} de ${tandas.length}`
                : null
          });
    try {
      await navigator.clipboard.writeText(texto);
      setAviso('');
      setCopiado(tipo);
      window.setTimeout(() => setCopiado(''), 2000);
    } catch {
      setAviso('No se pudo copiar. Revisa los permisos del navegador.');
    }
  }

  function aplicar() {
    const ids = new Set((fixedSelection ?? cards).map((c) => c.promptId ?? c.id));
    const lectura = parseResults(pegado, ids);
    if (lectura.total === 0) {
      setResumen(null);
      setAviso('No encontré ningún resultado. Pega el bloque entre ### RESULTADO y ### FIN.');
      return;
    }
    onApply(lectura.resultados);
    setResumen(lectura);
    setPegado('');
    setAviso('');
  }

  if (!abierto) {
    return (
      <div className="exchange-launcher">
        <button type="button" onClick={() => setAbierto(true)}>
          Estudiar con IA
        </button>
      </div>
    );
  }

  return (
    <section className="exchange" aria-label="Estudiar con IA">
      <header className="exchange-head">
        <h2>Estudiar con IA</h2>
        <button
          type="button"
          className="exchange-close"
          onClick={() => {
            setTandaManual(null);
            setAbierto(false);
          }}
        >
          Cerrar
        </button>
      </header>

      <h3>1 · Copia las tarjetas</h3>
      {!fixedSelection && (
      <div className="exchange-modes" role="tablist">
        {MODOS.map((m) => (
          <button
            key={m.id}
            role="tab"
            aria-selected={modo === m.id}
            className={modo === m.id ? 'active' : ''}
            onClick={() => setModo(m.id)}
          >
            {m.etiqueta} ({conteos[m.id]})
          </button>
        ))}
      </div>
      )}

      {!fixedSelection && modo === 'batch' && tandas.length > 1 && (
        <div className="exchange-batch">
          <button
            type="button"
            onClick={() => setTandaManual(Math.max(tandaSegura - 1, 0))}
            disabled={tandaSegura === 0}
          >
            ‹
          </button>
          <span>
            Tanda {tandaSegura + 1} de {tandas.length} · {sinDominar.length} sin dominar
            {tandaManual === null && ' · desde donde vas'}
          </span>
          <button
            type="button"
            onClick={() => setTandaManual(Math.min(tandaSegura + 1, tandas.length - 1))}
            disabled={tandaSegura >= tandas.length - 1}
          >
            ›
          </button>
        </div>
      )}

      <div className="exchange-copy">
        <button type="button" onClick={() => copiar('rules')}>
          {copiado === 'rules' ? 'Copiado' : 'Copiar reglas'}
        </button>
        <button type="button" onClick={() => copiar('cards')}>
          {copiado === 'cards' ? 'Copiado' : `Copiar tarjetas (${seleccion.length})`}
        </button>
      </div>

      <h3>2 · Pega lo que te devuelva la IA</h3>
      <textarea
        className="exchange-input"
        rows={4}
        value={pegado}
        placeholder={'### RESULTADO\ns1-t001 ✓\ns1-t002 ✗\n### FIN'}
        onChange={(event) => setPegado(event.target.value)}
        onKeyDown={(event) => event.stopPropagation()}
      />
      <button type="button" className="exchange-primary" onClick={aplicar} disabled={!pegado.trim()}>
        Aplicar al mazo
      </button>

      {aviso && <p className="exchange-note" role="status">{aviso}</p>}

      {resumen && (
        <p className="exchange-note" role="status">
          Marcadas <strong className="ok">{resumen.entendidas} entendidas</strong> y{' '}
          <strong className="warn">{resumen.noEntendidas} no entendidas</strong>.
          {!fixedSelection && ' El mazo avanza a la primera tarjeta que sigue sin dominar.'}
          {resumen.desconocidos.length > 0 && ` Ignoré ${resumen.desconocidos.length} id que no son de esta Sektion.`}
        </p>
      )}
    </section>
  );
}
