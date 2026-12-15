import { useEffect, useRef, useState } from 'react';
import { compareAnswer } from '../utils/compare.js';

export default function ProductionInput({ cardId, expected, language, onChecked }) {
  const [attempt, setAttempt] = useState('');
  const [result, setResult] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    setAttempt('');
    setResult(null);
    inputRef.current?.focus();
  }, [cardId]);

  function check() {
    if (result) return;
    const outcome = compareAnswer(attempt, expected);
    setResult(outcome);
    onChecked?.(outcome);
  }

  function retry() {
    setAttempt('');
    setResult(null);
    inputRef.current?.focus();
  }

  function onKeyDown(event) {
    event.stopPropagation();
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      check();
    }
  }

  const scoreClass = result && (result.exact ? 'ok' : result.score >= 60 ? 'warn' : 'bad');

  return (
    <section className="production" aria-label="Modo producción">
      <label className="production-label" htmlFor={`production-${cardId}`}>
        Escríbelo en {language === 'en' ? 'inglés' : 'alemán'} antes de voltear
      </label>
      <textarea
        id={`production-${cardId}`}
        ref={inputRef}
        className="production-input"
        rows={2}
        value={attempt}
        placeholder="Tu respuesta…"
        disabled={Boolean(result)}
        onChange={(event) => setAttempt(event.target.value)}
        onKeyDown={onKeyDown}
      />

      {result ? (
        <div className="production-result">
          <p className={`production-score ${scoreClass}`}>
            {result.exact
              ? '¡Exacto!'
              : `${result.score}% · ${result.hitCount} de ${result.expectedCount} palabras`}
          </p>
          <p className="production-diff">
            {result.words.map((item, index) => (
              <span key={index} className={item.hit ? 'hit' : 'miss'}>
                {item.word}
              </span>
            ))}
          </p>
          {result.extra.length > 0 && (
            <p className="production-extra">Sobra: {result.extra.join(' · ')}</p>
          )}
          <button type="button" className="production-retry" onClick={retry}>
            Reintentar
          </button>
        </div>
      ) : (
        <div className="production-actions">
          <button type="button" onClick={check}>
            Comprobar <kbd>Enter</kbd>
          </button>
          <span className="muted">o voltea la tarjeta para rendirte</span>
        </div>
      )}
    </section>
  );
}
