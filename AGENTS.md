# Repository Guidelines

## Project Structure & Module Organization

This repository is a React 18 flashcard application built with Vite. Application code lives in `src/`: route-level composition is in `App.jsx`, reusable UI is under `src/components/`, stateful logic is under `src/hooks/`, and shared helpers are under `src/utils/`. Global styling is in `src/styles.css`.

Flashcard content is stored as one JSON file per section in `src/data/<bookId>/sektion-N.json`. Source PDFs and authoring notes belong in `sources/` and are not bundled. PDF preparation utilities live in `tools/`. Vite configuration is in `vite.config.js`; production output is generated in `dist/`.

## Build, Test, and Development Commands

- `npm install` installs the dependencies recorded in `package-lock.json`.
- `npm run dev` starts Vite at `http://localhost:5173` with hot reload.
- `npm run build` creates an optimized production bundle in `dist/` and catches bundling errors.
- `npm run preview` serves the production bundle locally for final verification.

No automated test command is currently configured. Before submitting changes, run `npm run build` and manually exercise the affected routes and card interactions in the browser.

## Coding Style & Naming Conventions

Use modern ES modules and React function components. Follow the existing style: two-space indentation, single-quoted JavaScript strings, semicolons, and JSX split into readable blocks. Name components and their files in PascalCase (`CardDeck.jsx`), hooks with a `use` prefix (`useDeck.js`), and utilities in camelCase (`loadCards.js`). Keep component behavior focused and move reusable state or data logic into hooks or utilities.

Data identifiers use stable kebab-case slugs. Never rename an existing `bookId`, `sektionId`, or card `id`; these keys are used by `localStorage` and changing them loses user progress. Card IDs follow `s{N}-{NNN}`, such as `s3-014`.

## Testing & Content Validation

There is no test framework or coverage threshold yet. Validate UI changes at mobile and desktop widths. For JSON additions, confirm required fields (`bookId`, `bookTitle`, `sektionId`, `sektionTitle`, and `cards`) and inspect the browser console for warnings from `src/utils/loadCards.js`. Each card requires a unique, stable `id`, plus `front` and `back` values.

## Commit & Pull Request Guidelines

History uses imperative, content-focused subjects such as `Add Buch 32 flashcards: ...`. Keep the first phrase concise; add section or grammar details when changing content. Pull requests should describe the user-visible change, list validation performed, link relevant issues, and include screenshots for visual updates. Call out new or changed data IDs explicitly.
