"""Build a Buch's four -words vocabulary layers from ONE reviewed word list.

Usage: python3 tools/build-german-words.py tools/german-cards/buch-51-words.tsv

Each row: category (s = Sustantivos, v = Verbos, a = Adjetivos/Adverbios),
German, Spanish. The script emits all four layers so they cannot drift apart:

    sustantivos.json        ES -> DE, order 1
    verbos.json             ES -> DE, order 2
    adjetivos-adverbios.json ES -> DE, order 3
    mix.json                DE -> ES, order 4 (the union of the other three)

Every layer is sorted in German dictionary order (article dropped, umlauts
folded) and ids are assigned here as s{order}-{NNN}.
"""

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from german_cards_common import read_rows, sort_key

LAYERS = {
    's': ('sustantivos', 'Sustantivos', 1),
    'v': ('verbos', 'Verbos', 2),
    'a': ('adjetivos-adverbios', 'Adjetivos / Adverbios', 3),
}


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    source = Path(sys.argv[1])
    match = re.fullmatch(r'buch-(\d{2})-words\.tsv', source.name)
    if not match:
        raise SystemExit('Source must be named buch-NN-words.tsv')
    number = int(match.group(1))
    book_id = f'willkommen-vaughan-{number}-words'
    root = Path(__file__).resolve().parents[1]
    output = root / 'src' / 'data' / book_id

    directives, rows = read_rows(source, columns=3)
    book_title = directives.get('bookTitle', f'Buch {number} - Words')

    entries = {key: [] for key in LAYERS}
    seen = set()
    for line, (category, german, spanish) in rows:
        if category not in LAYERS:
            raise SystemExit(f'{source}:{line}: category must be s, v or a')
        if german in seen:
            raise SystemExit(f'{source}:{line}: duplicate German entry: {german}')
        seen.add(german)
        entries[category].append((german, spanish))

    empty = [LAYERS[key][1] for key, value in entries.items() if not value]
    if empty:
        raise SystemExit(f'{source}: no entries for {", ".join(empty)}')

    output.mkdir(parents=True, exist_ok=True)

    def write(sektion_id, title, order, cards):
        data = {
            'bookId': book_id,
            'bookTitle': book_title,
            'sektionId': sektion_id,
            'sektionTitle': title,
            'order': order,
            'cards': cards,
        }
        path = output / f'{sektion_id}.json'
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        print(f'{path}: {len(cards)} cards')

    everything = []
    for key, (sektion_id, title, order) in LAYERS.items():
        pairs = sorted(entries[key], key=lambda pair: sort_key(pair[0]))
        write(sektion_id, title, order, [
            {'id': f's{order}-{index:03}', 'front': spanish, 'back': german}
            for index, (german, spanish) in enumerate(pairs, 1)
        ])
        everything.extend(pairs)

    everything.sort(key=lambda pair: sort_key(pair[0]))
    write('mix', 'Mix', 4, [
        {'id': f's4-{index:03}', 'front': german, 'back': spanish}
        for index, (german, spanish) in enumerate(everything, 1)
    ])
    print(f'TOTAL {book_title}: {len(everything)} words')


if __name__ == '__main__':
    main()
