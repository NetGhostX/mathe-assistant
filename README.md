# Mathe-Assistant

A personal maths tutor for Höhere Mathematik 1 (FH Aachen). The first page is the
"Werkbank" for lesson 3.3 "Betrag und Argument". All app text is German.

## Run it on your PC (Windows, macOS or Linux)

You need, once:

- Node.js 22 LTS (Next.js 16 needs at least 20.9): https://nodejs.org
- pnpm 10: in a terminal run `corepack enable` (comes with Node), or `npm install -g pnpm@10`

Then, in the project folder:

```
pnpm install
pnpm dev
```

Open http://localhost:3000. It goes straight to lesson 3.3.

In development the app pretends that lessons 3.1 and 3.2 are already proven
(`.env.development`, `NEXT_PUBLIC_DEV_SEED=1`), so that 3.3 is open. The top bar
then shows "Entwicklermodus" and a "Zurücksetzen" button that clears your saved
progress. Progress lives in the browser (localStorage); there is no login yet.

## Checks

```
pnpm typecheck     # TypeScript, strict
pnpm lint          # ESLint
pnpm test          # Vitest: lesson spec, answer checking, progress rules, lab grid
pnpm build         # production build
```

End-to-end tests and screenshots use Playwright. The first time:

```
pnpm exec playwright install chromium
pnpm test:e2e                                # all browser tests
pnpm exec playwright test screenshots        # writes docs/screenshots/
```

They start `pnpm dev` themselves if it is not running.

## Maths engine (SymPy)

The lesson spec is checked with SymPy before anything uses it. You need uv:
https://docs.astral.sh/uv/getting-started/installation/ (uv installs the right
Python by itself).

```
pnpm check:spec                                          # pytest, from the project folder
cd engine
uv run python -m mathe_engine.spec_check                 # checks every fact and formula in content/lessons
uv run python -m mathe_engine.lab_grid                   # rewrites content/checks/lab-grid.json
```

## Where things are

- `content/lessons/3-3-betrag-und-argument.json`: the lesson spec, the single source
  of truth for chapters, captions, notes, lab and exercises
- `content/chapters/03-komplexe-zahlen.json`: lessons 3.1 to 3.6 and what each needs
- `engine/`: SymPy checks (Python, uv)
- `src/app/lektion/[slug]/`: the lesson page
- `src/components/werkbank/`: top bar, Werkzeugkasten, stage, Notizen, Labor, Prüfe dich
- `src/lib/answers/`: answer parsing and checking
- `src/lib/progress/`: saved attempts, proofs and lesson status
- `src/styles/hairline.css`: Hairline design tokens (dark and light)
