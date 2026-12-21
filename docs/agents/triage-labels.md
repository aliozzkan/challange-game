# Triage Labels

The skills speak in terms of five canonical triage roles. This file maps those roles to Multica labels and statuses.

| Role in mattpocock/skills | In Multica                | Meaning                                  |
| ------------------------- | ------------------------- | ---------------------------------------- |
| `needs-triage`            | label `needs-triage`      | Maintainer needs to evaluate this issue  |
| `needs-info`              | status `blocked`          | Waiting on reporter for more information |
| `ready-for-agent`         | label `ready-for-agent`   | Fully specified, ready for an AFK agent  |
| `ready-for-human`         | label `ready-for-human`   | Requires human implementation            |
| `wontfix`                 | status `cancelled`        | Will not be actioned                     |

- Add a label: `multica issue label add <id> <label-id>`. Find the ID by name with `multica label list --output json`.
- Set a status: `multica issue status <id> blocked` or `multica issue status <id> cancelled`.
- `ready-for-human` issues are assigned to the Leader for now.

When a skill mentions a role (e.g. "apply the AFK-ready triage label"), use the corresponding label or status from this table.
