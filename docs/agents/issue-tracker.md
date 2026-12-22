# Issue tracker: Other: Multica

Issues and specs for this repo live in Multica, in the **ChallangeRace** project. Use the `multica` CLI; prefer `--output json`.

`.scratch/` is a read-only archive. Never write new issues or specs there.

## When a skill says "publish to the issue tracker"

- **Publish a spec**: open an issue in the ChallangeRace project and write the spec into its description.

  ```
  multica issue create --title "<spec title>" --project 48281127-ae44-4444-bbed-84f0bf330655 --description-file ./spec.md
  ```

- **Publish a ticket**: open a sub-issue of the spec issue, unassigned. Order is given with `--stage`; the description has a `## Blocked by` section.

  ```
  multica issue create --title "<ticket title>" --parent <spec-issue-id> --project 48281127-ae44-4444-bbed-84f0bf330655 --stage <N> --description-file ./ticket.md
  ```

## When a skill says "fetch the relevant ticket"

```
multica issue get <id> --output json
multica issue comment list <id> --compact --output json
```

## When a skill says "comment"

Write the body to a file in the working directory, then:

```
multica issue comment add <id> --content-file ./comment.md
```

## Wayfinding operations

Used by `/wayfinder`. The workspace has five labels: `wayfinder:map`, `wayfinder:research`, `wayfinder:prototype`, `wayfinder:grilling`, `wayfinder:task` (`multica label list`). Attach one with its **id**, not its name:

```
multica label list --output json          # find <label-id>
multica issue label add <issue-id> <label-id>
```

- **Map**: the parent issue, carrying the `wayfinder:map` label. Its description is the map body from the wayfinder skill (Destination / Notes / Decisions so far / Not yet specified / Out of scope).

  ```
  multica issue create --title "<map title>" --project <project-id> --description-file ./map.md
  multica issue label add <map-id> <wayfinder:map-label-id>
  ```

- **Child ticket**: a sub-issue of the map (`--parent <map-id>`). The type is recorded as a label, never in the body: attach exactly one of `wayfinder:research`, `wayfinder:prototype`, `wayfinder:grilling`, `wayfinder:task`. Read the label to learn the type.

  ```
  multica issue create --title "<ticket title>" --parent <map-id> --project <project-id> --description-file ./ticket.md
  multica issue label add <id> <wayfinder:type-label-id>
  ```

- **Blocking**: the Multica CLI has no native dependency command between issues, so use the fallback: a `## Blocked by` section in the child's description. A child is unblocked when every issue it lists is `done`.
- **Frontier**: children of the map (`multica issue children <map-id> --output json`) that are unassigned, not `done`, and whose blockers are all `done`.
- **Claim**: assign the child, then set it `in_progress`, before any work. Assigning to an agent starts a run for that agent.

  ```
  multica issue assign <id> --to <agent-or-member>
  multica issue status <id> in_progress
  ```

- **Resolve**: post the answer as a comment starting with an `## Answer` heading, set `done`, then append a one-line summary to the map's "Decisions so far", linking the ticket by its title.

  ```
  multica issue comment add <id> --content-file ./answer.md
  multica issue status <id> done
  multica issue get <map-id> --output json   # copy the description into ./map.md
  # add under "## Decisions so far":  - [<ticket title>](mention://issue/<id>): <one-line gist>
  multica issue update <map-id> --description-file ./map.md
  ```
