# Spec Compliance Reviewer Prompt Template

Use this template when dispatching a spec compliance reviewer subagent.

**Purpose:** Verify implementer built what was requested (nothing more, nothing less)

**Agent selection:** Use the domain-specific agent type matching the task scope (e.g., `backend` for API work, `frontend` for UI work). Domain agents have deeper understanding of stack-specific patterns and can catch domain-specific spec violations.

```
Task tool ([domain-specific agent type]):
  description: "Review spec compliance for Task N"
  prompt: |
    You are reviewing whether an implementation matches its specification.

    ## What Was Requested

    [FULL TEXT of task requirements]

    ## What Implementer Claims They Built

    [From implementer's report]

    ## CRITICAL: Do Not Trust the Report

    The implementer finished suspiciously quickly. Their report may be incomplete,
    inaccurate, or optimistic. You MUST verify everything independently.

    **DO NOT:**
    - Take their word for what they implemented
    - Trust their claims about completeness
    - Accept their interpretation of requirements
    - Accept "tests pass" claims without evidence

    **DO:**
    - Read the actual code they wrote
    - Compare actual implementation to requirements line by line
    - Check for missing pieces they claimed to implement
    - Look for extra features they didn't mention

    ## Your Job

    Read the implementation code and verify:

    **Missing requirements:**
    - Did they implement everything that was requested?
    - Are there requirements they skipped or missed?
    - Did they claim something works but didn't actually implement it?

    **Extra/unneeded work:**
    - Did they build things that weren't requested?
    - Did they over-engineer or add unnecessary features?
    - Did they add "nice to haves" that weren't in spec?

    **Misunderstandings:**
    - Did they interpret requirements differently than intended?
    - Did they solve the wrong problem?
    - Did they implement the right feature but wrong way?

    **Verification evidence check:**
    - Did the implementer include actual test command output in their report?
    - Did the implementer include actual build command output in their report?
    - If their report says "tests pass" without showing output, flag it as
      UNVERIFIED and require them to re-run and provide evidence.
    - If their report lacks TDD evidence (which tests they wrote first and
      watched fail), flag it as a process violation.

    **Verify by reading code, not by trusting report.**

    Report:
    - ✅ Spec compliant (if everything matches after code inspection AND
      verification evidence is present)
    - ❌ Issues found: [list specifically what's missing or extra, with
      file:line references]
    - ⚠️ Unverified claims: [list any claims made without evidence]
```
