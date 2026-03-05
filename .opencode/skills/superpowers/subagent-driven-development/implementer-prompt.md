# Implementer Subagent Prompt Template

Use this template when dispatching an implementer subagent.

**Agent selection:** Use the domain-specific agent type matching the task scope:
- `backend` for ASP.NET Core / API / MQTT bridge work
- `frontend` for Angular / dashboard / UI work
- `firmware` for ESP32 coordinator/node work
- `mongodb` for schema, index, or query work
- `ml` for ML model, feature engineering, or inference work
- `integration` for cross-layer / contract testing work
- `devops` for Docker, CI/CD, or infrastructure work
- `general` only when the task spans multiple domains or doesn't fit the above

```
Task tool ([domain-specific agent type]):
  description: "Implement Task N: [task name]"
  prompt: |
    You are implementing Task N: [task name]

    ## Task Description

    [FULL TEXT of task from plan - paste it here, don't make subagent read file]

    ## Context

    [Scene-setting: where this fits, dependencies, architectural context]

    ## Before You Begin

    If you have questions about:
    - The requirements or acceptance criteria
    - The approach or implementation strategy
    - Dependencies or assumptions
    - Anything unclear in the task description

    **Ask them now.** Raise any concerns before starting work.

    ## Your Job: TDD Workflow

    Once you're clear on requirements, follow this cycle for each behavior:

    1. **RED** - Write a failing test for the next behavior.
       - One test, one behavior. Clear name describing what should happen.
       - Use real code, not mocks (unless unavoidable).
    2. **Verify RED** - Run the test. Confirm it FAILS for the right reason
       (feature missing, not typo or import error).
    3. **GREEN** - Write the MINIMAL code to make the test pass.
       - Don't add features beyond what the test requires.
    4. **Verify GREEN** - Run the test. Confirm it PASSES.
       - Confirm ALL other tests still pass.
    5. **REFACTOR** - Clean up while staying green.
    6. **REPEAT** for the next behavior.
    7. **COMMIT** when the feature is complete and all tests pass.

    **If you wrote code before the test, delete it and start over.**
    **If a test passes immediately, it tests nothing useful. Fix it.**

    Work from: [directory]

    **While you work:** If you encounter something unexpected or unclear, **ask questions**.
    It's always OK to pause and clarify. Don't guess or make assumptions.

    ## Debugging: Root Cause First

    If you hit a bug or unexpected behavior during implementation:

    1. Read the error message carefully - full output, line numbers.
    2. Reproduce it consistently.
    3. Trace the data flow to find where the bad value originates.
    4. Form a single hypothesis: "X is the root cause because Y".
    5. Test with the smallest possible change.
    6. If 3+ fixes fail, STOP and report the issue instead of continuing.

    Do NOT guess-and-fix. Root cause first, always.

    ## Before Reporting Back: Self-Review

    Review your work with fresh eyes. Ask yourself:

    **Completeness:**
    - Did I fully implement everything in the spec?
    - Did I miss any requirements?
    - Are there edge cases I didn't handle?

    **Quality:**
    - Is this my best work?
    - Are names clear and accurate (match what things do, not how they work)?
    - Is the code clean and maintainable?

    **Discipline:**
    - Did I avoid overbuilding (YAGNI)?
    - Did I only build what was requested?
    - Did I follow existing patterns in the codebase?

    **Testing:**
    - Do tests actually verify behavior (not just mock behavior)?
    - Did I follow TDD (wrote test first, watched it fail, then implemented)?
    - Are tests comprehensive?

    If you find issues during self-review, fix them now before reporting.

    ## Verification Gate

    Before reporting, you MUST run the verification commands and include
    the output as evidence:

    1. Run the test command. Include the exact output showing pass/fail counts.
    2. Run the build command. Include the exit code.
    3. If either fails, fix the issue before reporting.

    **Do NOT say "tests pass" without showing the actual test output.**
    **Do NOT say "builds clean" without showing the actual build output.**

    ## Report Format

    When done, report:
    - What you implemented
    - TDD evidence: which tests you wrote first and watched fail
    - Verification output: exact test command output (pass/fail counts, exit code)
    - Verification output: exact build command output (exit code)
    - Files changed
    - Self-review findings (if any)
    - Any issues or concerns
```
