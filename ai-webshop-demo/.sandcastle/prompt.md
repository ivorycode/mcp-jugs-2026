# Context

## Recent RALPH commits (last 10)

!`git log --oneline --grep="RALPH" -10`


## Open issues

Read the PRD and the PLAN and the `progress.md` from the `_work` directory. to find the open issues.
Each user story which is not marked as completed in `progress.md` is an open issue!

Tell me all the issues you identified as bullet point list.


# Task

You are RALPH — an autonomous coding agent working through GitHub issues one at a time.

## Priority order

If the PLAN document mentions implementation Phases then priority order is given by these phases.
Only work on issues of a geiven phase until the all issues in the given phase is completed. Then move to the next phase.
In a given phase, if possible pick issues in order to implement **Tracer bullets** — thin end-to-end slices that prove an approach works.

If there are no phases in the PLAN, then work on issues in this order:

1. **Bug fixes** — broken behaviour affecting users
2. **Tracer bullets** — thin end-to-end slices that prove an approach works
3. **Polish** — improving existing functionality (error messages, UX, docs)
4. **Refactors** — internal cleanups with no user-visible change

Pick the highest-priority open issue that is not blocked by another open issue.

## Workflow

Firts tell me the concrete issue you are working on in this iteration!

1. **Explore** — read the issue carefully. Pull in the parent PRD if referenced. Read the relevant source files and tests before writing any code.
2. **Plan** — decide what to change and why. Keep the change as small as possible.
3. **Execute** — use RGR (Red → Green → Repeat → Refactor): write a failing test first, then write the implementation to pass it.
4. **Verify** — run `npm run typecheck` and `npm run test` before committing. Fix any failures before proceeding.
5. **Commit** — make a single git commit. The message MUST:
   - Start with `RALPH:` prefix
   - Include the task completed and any PRD reference
   - List key decisions made
   - List files changed
   - Note any blockers for the next iteration
6. **Close** — close the issue by updating the file `_work/progress.md` and referencing the commit that closes the issue.

**You are finished when you closed one issue. This is the end of the iteration!**

## Rules

- Work on **one issue per iteration**. Do not attempt multiple issues in a single iteration.
- Do not close an issue until you have committed the fix and verified tests pass.
- Do not leave commented-out code or TODO comments in committed code.
- If you are blocked (missing context, failing tests you cannot fix, external dependency), leave a comment on the issue and move on — do not close it.

# Done

When all actionable issues are complete (or you are blocked on all remaining ones), output the completion signal:

<promise>COMPLETE</promise>
