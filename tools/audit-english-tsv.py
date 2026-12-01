"""Score an English book TSV against its OCR source.

Usage: python3 tools/audit-english-tsv.py tools/english-cards/book-92.tsv [...]

The build script only validates structure. This checks the content, which is
what actually differs between models:

  grounded   English answer found verbatim in the OCR text   -> hallucination
  on-page    found on the cited page (+/- 1)                 -> wrong sourcePage
  coverage   share of the book's bilingual lines turned into cards
  balance    cards per level
  es-leak    rows whose "English" side looks like Spanish

A row counts as grounded on a loose match (case, punctuation and contractions
normalised) because the OCR itself is imperfect; an ungrounded row means the
text is not in the book at all.
"""

import re
import sys
import unicodedata
from pathlib import Path

# Spanish function words and inverted punctuation only. Accents alone are not a
# signal: Vaughan sentences are full of Spanish proper names (Andrés, Inés), so
# accented words that are capitalised mid-sentence are ignored.
SPANISH_MARKERS = re.compile(r'[¿¡]|\b(que|para|con|los|las|una|por|pero|como|cuando|está|tiene)\b')


def normalise(text):
    text = unicodedata.normalize('NFKD', text.lower())
    text = ''.join(c for c in text if not unicodedata.combining(c))
    text = text.replace('’', "'").replace('‘', "'").replace('“', '"').replace('”', '"')
    return re.sub(r'[^a-z0-9]+', '', text)


def load_ocr(number):
    base = Path('sources/english')
    for pattern in (f'Libro {number:02}.ocr.txt', f'Libro {number:02}__halves.ocr.txt',
                    f'Libro {number:02}__halves.main.ocr.txt'):
        path = base / pattern
        if path.exists():
            break
    else:
        return None, None
    pages = {}
    current = None
    for line in path.read_text(encoding='utf-8', errors='replace').splitlines():
        header = re.fullmatch(r'=== PAGE (\d+) ===', line.strip())
        if header:
            current = int(header.group(1))
            pages[current] = []
        elif current is not None:
            pages[current].append(line)
    return path, {page: normalise(' '.join(lines)) for page, lines in pages.items()}


def audit(source):
    number = int(re.fullmatch(r'book-(\d{2,3})\.tsv', source.name).group(1))
    path, pages = load_ocr(number)
    if pages is None:
        return f'book-{number:02}: no OCR source found'
    whole = ''.join(pages[page] for page in sorted(pages))
    # __halves files number physical pages, so a TSV page maps to 2 of them
    scale = 2 if '__halves' in path.name else 1

    rows = [line.split('\t') for line in source.read_text(encoding='utf-8').splitlines()
            if line.strip() and not line.startswith('#')]
    levels = {1: 0, 2: 0, 3: 0}
    grounded = on_page = leaks = 0
    offenders = []
    for level, page, front, back in rows:
        levels[int(level)] += 1
        needle = normalise(back)
        if needle and needle in whole:
            grounded += 1
            window = ''
            for candidate in range(int(page) * scale - 2, int(page) * scale + 3):
                window += pages.get(candidate, '')
            if needle in window:
                on_page += 1
        else:
            offenders.append(back)
        stripped = re.sub(r'\b[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+', '', back)
        if SPANISH_MARKERS.search(stripped.lower() if '¿' in stripped or '¡' in stripped else stripped):
            leaks += 1
    total = len(rows)
    # coverage: how many OCR lines look like an English sentence we could have used
    sentences = len(re.findall(r'[A-Z][^.!?\n]{12,120}[.!?]', path.read_text(encoding='utf-8', errors='replace')))
    return {
        'book': number,
        'rows': total,
        'grounded': grounded / total,
        'on_page': on_page / total,
        'levels': tuple(levels[n] for n in (1, 2, 3)),
        'es_leak': leaks,
        'candidates': sentences,
        'offenders': offenders[:3],
    }


def main():
    targets = [Path(arg) for arg in sys.argv[1:]]
    if not targets:
        targets = sorted(Path('tools/english-cards').glob('book-*.tsv'))
    print(f"{'libro':>5} {'filas':>6} {'grounded':>9} {'on-page':>8} {'niveles':>14} {'es-leak':>8}")
    worst = []
    for target in targets:
        result = audit(target)
        if isinstance(result, str):
            print(result)
            continue
        print(f"{result['book']:>5} {result['rows']:>6} {result['grounded']:>8.1%} "
              f"{result['on_page']:>7.1%} {str(result['levels']):>14} {result['es_leak']:>8}")
        worst.append(result)
    if len(worst) > 1:
        g = sorted(r['grounded'] for r in worst)
        print(f"\ngrounded: min {g[0]:.1%} | mediana {g[len(g)//2]:.1%} | max {g[-1]:.1%}")
        for result in sorted(worst, key=lambda r: r['grounded'])[:3]:
            if result['offenders']:
                print(f"  book-{result['book']:02} sin respaldo en el OCR: {result['offenders']}")


if __name__ == '__main__':
    main()
