# Repository Guidelines

## Project Structure & Module Organization

This repository is currently empty aside from this contributor guide. When adding implementation files, keep the layout predictable:

- `src/` for application or library source code.
- `tests/` for automated tests that mirror the `src/` structure.
- `assets/` for static files such as images, fixtures, or sample camera data.
- `docs/` for design notes, architecture decisions, and usage documentation.

Avoid placing generated output, local caches, or large binary artifacts at the repository root.

## Build, Test, and Development Commands

No build system or package manager files are present yet. Add the relevant scripts when introducing the first toolchain, and document them here. Prefer standard command names, for example:

- `npm run dev` to start a local development server.
- `npm test` or `python -m pytest` to run the full test suite.
- `npm run build` or `make build` to create production artifacts.
- `npm run lint` or `ruff check .` to run static checks.

Keep commands runnable from the repository root.

## Coding Style & Naming Conventions

Follow the conventions of the language and framework introduced in the codebase. Use consistent indentation across each file type, descriptive names, and small modules with clear responsibilities. Prefer lowercase, hyphenated directory names such as `camera-models/` or `render-pipelines/`; use language-native naming for files and symbols.

If a formatter or linter is added, commit its configuration and make it the source of truth.

## Testing Guidelines

Place tests under `tests/` or beside source files only if the chosen framework expects that layout. Name tests after the behavior under test, for example `test_camera_projection.py` or `render-pipeline.test.ts`. Add regression tests for bug fixes and cover edge cases around rendering math, file parsing, and configuration defaults.

## Commit & Pull Request Guidelines

This directory is not currently a Git repository, so no existing commit convention is available. Use short, imperative commit messages such as `Add camera projection tests` or `Document render pipeline setup`.

Pull requests should include a concise summary, the commands used to verify the change, linked issues when applicable, and screenshots or sample outputs for visual rendering changes.

## Security & Configuration Tips

Do not commit secrets, private camera feeds, API keys, or machine-specific paths. Store local configuration in ignored environment files such as `.env.local`, and document required variables with safe example values.
