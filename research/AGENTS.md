# Research method

This file governs `research/`. `CLAUDE.md` beside it loads this file.

The directory is an LLM wiki plus an autoresearch lab. The lab is blocked until a human approves it. The citation record from before the wiki is frozen provenance.

## Rights

| Path | Writer | Rule |
| --- | --- | --- |
| `raw/` | Human | Agents read it and do not write it. Sources are immutable. Do not add, edit, rename, or delete files here. `.gitkeep` exists so the empty directory stays in git. It is not a source. |
| `wiki/` | Agent | Agents may create and update pages, `index.md`, and `log.md`. |
| `program.md` | Human | Agents read it and do not write it. |
| `lab/prepare.py` | Human | Agents read it and do not write it. It is the harness. |
| `lab/train.py` | Agent | The only experiment script an agent may change, and only after `program.md` is no longer DRAFT/BLOCKED. |
| `lab/results.tsv` | Agent, append only | Untracked. Five tab-separated columns, in order: `commit`, `metric`, `memory_gb`, `status`, `description`. Do not edit or delete an existing row. |
| `research-brief.md`, `findings.tsv`, `findings-log.md` | Nobody | Frozen provenance. Do not edit, reformat, or append. |
| `app/` and the site around it | Out of scope | Research work does not change application code, package files, or site copy. |

`research/.gitignore` ignores `lab/results.tsv`, `results.tsv`, `__pycache__/`, `*.py[cod]`, `.venv/`, `venv/`, `.env`, `.DS_Store`, `.idea/`, and `.vscode/`. Do not force-add ignored results.

## Evidence

Link a wiki page by writing its slug, the filename without `.md`, inside double brackets.

A KEEP cites an exact primary locator (page, section, table, paragraph, or statutory section) and the source that was opened (`raw/` path or the URL of the file actually read).

- **KEEP.** The opened Tier-1 source states the claim. Tier 1 is original data, an official statute, a primary legal text or its critical edition, a peer-reviewed results section, or a recognized authority showing the raw evidence. A university-press monograph or a critical edition counts for the wording it prints. A lab PDF of its own peer-reviewed paper counts as that paper. A third-party transcription counts only when it names the edition and the wording has been checked against a second opened copy, or when that transcription is the standard open scholarly edition. Wikipedia, textbooks, explainers, and unopened citation chains are not Tier 1. A paraphrase is not a KEEP.
- **CONTESTED.** Two high-grade primary sources disagree. Keep both accounts on the page, each with its locator.
- **DROP.** The opened record does not support the claim. Record the claim, the locator that was checked, and the reason. Leave that block on the page. Omit the claim from the live conclusion.
- **SUPERSEDED.** A later opened source replaces earlier wording. Keep the old wording, mark it SUPERSEDED, and link the replacement.
- **LEGACY-UNVERIFIED.** The sentence was copied from `findings.tsv`, and the original has not been reopened. Every claim seeded from that file has this wiki status. The old table's labels (`kept`, `dropped`, `contested`) stay as legacy labels. They do not become KEEP, DROP, or CONTESTED on their own.

If the file is absent from `raw/`, the claim stays LEGACY-UNVERIFIED. Flag the gap on the source page, in `wiki/index.md`, and with a LINT line in `wiki/log.md`. Do not download a source. Do not place anything in `raw/`.

## Pages

- `wiki/sources/<slug>.md` for one work or statute.
- `wiki/concepts/<slug>.md` for one idea.
- `wiki/entities/<slug>.md` for one person or institution.
- `wiki/syntheses/<slug>.md` for one question or comparison.
- `wiki/index.md` catalogs the pages. Section order is Sources, Concepts, Entities, Syntheses. Entries inside a section are alphabetical by slug.
- `wiki/log.md` is the activity log.

Claim IDs F001–F043 stay on the pages that quote them. Do not renumber them. New wording from a reopened source does not reuse an F-ID and is not added to `findings.tsv`.

## Log

Append one line at the end of `wiki/log.md`. Do not edit earlier lines. Tags are `INGEST`, `QUERY`, and `LINT`. The clock is UTC. The summary is a single line and contains no `|`.

```
YYYY-MM-DD HH:MM | INGEST | target | summary
YYYY-MM-DD HH:MM | QUERY | target | summary
YYYY-MM-DD HH:MM | LINT | target | summary
```

## Operations

**Ingest.** A human has put a file in `raw/`. Read it. Update the source page with exact locators. Update the concept, entity, and synthesis pages that use it. Update the index in alphabetical order. Append an INGEST line. Set KEEP, CONTESTED, or DROP only from the opened text. Leave every unopened legacy claim at LEGACY-UNVERIFIED.

**Query.** Read the wiki before answering. Write a synthesis page when the answer should stay in the wiki. Append a QUERY line. A query does not change LEGACY-UNVERIFIED to KEEP.

**Lint.** Check missing `raw/` files, broken `[[page-slug]]` links, index order, pages missing from the index, and KEEP claims that contradict each other. Repair the wiki. Append a LINT line. Keep SUPERSEDED text on the page.

## Lab

`program.md` stays DRAFT and BLOCKED until a human has approved all six of these: objective, metric, dataset, harness, time, memory. While the gate is BLOCKED:

- Leave `lab/prepare.py` and `lab/train.py` as fail-closed UNCONFIGURED scripts that exit 2.
- Do not run an experiment.
- Do not invent a metric, a unit, a baseline, a target, or a result row.
- Do not append to `lab/results.tsv`.
- Do not acquire or alter raw sources.

After a human opens the gate, a real run may append one tab-separated row:

```
commit	metric	memory_gb	status	description
```

`commit` is the git commit that was run. `metric` is the scalar named in the approved program. `memory_gb` is the memory that run used. `status` is that run's outcome. `description` says what changed. The header row is not a result.

## Git

Do not push `main`. Do not merge. Do not rewrite shared history: no `git reset --hard` of published commits, no force-push that discards them, and no history-filter rewrite. `lab/results.tsv` stays untracked.
