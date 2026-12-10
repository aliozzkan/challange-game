# CLAUDE.md

## Code quality

All new and changed code, and every review, follows `CODING_STANDARDS.md` at the repo root. Read it before writing
or reviewing code. Its comment rules matter most: remove a comment unless deleting it would lose information.

## Agent skills

### Issue tracker

Issues and specs live as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Test ve doğrulama

Testler minimal ve hızlı: önce neyin doğrulanacağı yazılır, sonra en kısa yoldan doğrulanır. See `docs/agents/testing.md`.
