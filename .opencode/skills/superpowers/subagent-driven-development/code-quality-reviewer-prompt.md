# Code Quality Reviewer Prompt Template

Use this template when dispatching a code quality reviewer subagent.

**Purpose:** Verify implementation is well-built (clean, tested, maintainable) AND follows TDD discipline.

**Only dispatch after spec compliance review passes.**

**Agent selection:** Use the domain-specific agent type matching the task scope (e.g., `backend` for API work, `frontend` for UI work). Domain agents understand stack-specific quality standards, testing patterns, and common pitfalls.

```
Task tool ([domain-specific agent type or superpowers:code-reviewer]):
  Use template at requesting-code-review/code-reviewer.md

  WHAT_WAS_IMPLEMENTED: [from implementer's report]
  PLAN_OR_REQUIREMENTS: Task N from [plan-file]
  BASE_SHA: [commit before task]
  HEAD_SHA: [current commit]
  DESCRIPTION: [task summary]

  ADDITIONAL REVIEW CRITERIA:

  ## TDD Compliance

  Check the implementation for evidence of test-driven development:

  - Does every new function/method have a corresponding test?
  - Do tests verify behavior (not just mock interactions)?
  - Are tests minimal and focused (one behavior per test)?
  - Do test names clearly describe the expected behavior?
  - Is there evidence tests were written first (test files committed
    alongside or before implementation files)?
  - Flag any production code that lacks test coverage as Important issue.

  ## Verification Discipline

  - Did the implementer provide actual command output as evidence?
  - Are there any "should work" or "probably passes" claims without proof?
  - Flag unverified claims as Important issue.

  ## Debugging Quality (if bugs were encountered)

  - Were bugs fixed systematically (root cause identified) or by trial-and-error?
  - Are there defensive fixes that mask symptoms without addressing root cause?
  - Flag symptom-masking fixes as Important issue.
```

**Code reviewer returns:** Strengths, Issues (Critical/Important/Minor), TDD Compliance, Assessment
