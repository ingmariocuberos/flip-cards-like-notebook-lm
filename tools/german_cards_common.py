"""Shared helpers for the Buch (German) card builders."""

import re
import unicodedata

ARTICLES = ('der', 'die', 'das')


def sort_key(german: str) -> str:
    """German dictionary order: drop the article, fold umlauts, ignore case.

    Reproduces the ordering of the existing willkommen-vaughan-N-words files,
    where 'darueber' sorts before 'darum' because ue folds to u.
    """
    word = re.sub(rf'^({"|".join(ARTICLES)})\s+', '', german.strip(), flags=re.IGNORECASE)
    word = word.replace('ß', 'ss')
    folded = unicodedata.normalize('NFD', word)
    return ''.join(char for char in folded if not unicodedata.combining(char)).lower()


def read_rows(source, columns):
    """Yield (line number, directives, row) from a '#!'-annotated TSV."""
    import csv

    directives = {}
    rows = []
    with source.open(newline='', encoding='utf-8') as handle:
        for number, raw in enumerate(handle, 1):
            line = raw.rstrip('\n')
            if line.startswith('#!'):
                key, _, value = line[2:].partition('=')
                if not value.strip():
                    raise ValueError(f'{source}:{number}: directive needs "key = value"')
                directives[key.strip()] = value.strip()
                continue
            if not line.strip() or line.startswith('#'):
                continue
            row = next(csv.reader([line], delimiter='\t'))
            if len(row) != columns:
                raise ValueError(f'{source}:{number}: expected {columns} columns, got {len(row)}')
            if any(not field.strip() for field in row):
                raise ValueError(f'{source}:{number}: empty field')
            rows.append((number, [field.strip() for field in row]))
    if not rows:
        raise ValueError(f'{source}: no rows')
    return directives, rows
