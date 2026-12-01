"""Build one Buch's three Sektionen from a reviewed tab-separated card source.

Usage: python3 tools/build-german-cards.py tools/german-cards/buch-51.tsv

Header directives (one per line, before or among the rows):

    #! bookTitle = Buch 51
    #! sektion1  = Sektion 1: das Wetter
    #! sektion2  = ...
    #! sektion3  = ...

Each row: sektion (1/2/3), kind (t = translation, g = pedagogical), PDF page,
front, back. Card ids are assigned here — never by hand — as s{N}-t{NNN} /
s{N}-g{NNN}, strictly consecutive per Sektion and kind.
"""

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from german_cards_common import read_rows

KINDS = ('t', 'g')


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    source = Path(sys.argv[1])
    match = re.fullmatch(r'buch-(\d{2})\.tsv', source.name)
    if not match:
        raise SystemExit('Source must be named buch-NN.tsv')
    number = int(match.group(1))
    book_id = f'willkommen-vaughan-{number}'
    root = Path(__file__).resolve().parents[1]
    output = root / 'src' / 'data' / book_id

    directives, rows = read_rows(source, columns=5)
    book_title = directives.get('bookTitle', f'Buch {number}')
    titles = {}
    for sektion in (1, 2, 3):
        title = directives.get(f'sektion{sektion}')
        if not title:
            raise SystemExit(f'{source}: missing "#! sektion{sektion} = ..." directive')
        titles[sektion] = title

    cards = {sektion: {kind: [] for kind in KINDS} for sektion in (1, 2, 3)}
    seen = {sektion: set() for sektion in (1, 2, 3)}
    pages = {}
    for line, (sektion_text, kind, page_text, front, back) in rows:
        if sektion_text not in ('1', '2', '3'):
            raise SystemExit(f'{source}:{line}: sektion must be 1, 2 or 3')
        if kind not in KINDS:
            raise SystemExit(f'{source}:{line}: kind must be t or g')
        sektion, page = int(sektion_text), int(page_text)
        if page < 1:
            raise SystemExit(f'{source}:{line}: page must be >= 1')
        if front in seen[sektion]:
            raise SystemExit(f'{source}:{line}: duplicate front in Sektion {sektion}: {front}')
        seen[sektion].add(front)
        bucket = cards[sektion][kind]
        bucket.append({'id': f's{sektion}-{kind}{len(bucket) + 1:03}', 'front': front, 'back': back})
        pages.setdefault(sektion, []).append(page)

    for sektion in (1, 2, 3):
        if not cards[sektion]['t']:
            raise SystemExit(f'{source}: Sektion {sektion} has no translation cards')

    output.mkdir(parents=True, exist_ok=True)
    total = 0
    for sektion in (1, 2, 3):
        ordered = cards[sektion]['t'] + cards[sektion]['g']
        data = {
            'bookId': book_id,
            'bookTitle': book_title,
            'sektionId': f'sektion-{sektion}',
            'sektionTitle': titles[sektion],
            'order': sektion,
            'cards': ordered,
        }
        path = output / f'sektion-{sektion}.json'
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        span = pages[sektion]
        print(f'{path}: {len(ordered)} cards '
              f'({len(cards[sektion]["t"])} t + {len(cards[sektion]["g"])} g), '
              f'pages {min(span)}-{max(span)}')
        total += len(ordered)
    print(f'TOTAL {book_title}: {total} cards')


if __name__ == '__main__':
    main()
