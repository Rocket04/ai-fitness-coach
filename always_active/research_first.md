# Research First — Mandatory Web Search Protocol

## Rationale

This project uses a ~20B parameter active model. For non-trivial tasks, the model's parametric knowledge alone is insufficient. Web search provides grounded, current, and context-rich information that dramatically improves output quality.

These rules are **not optional**. They are enforced as invariant requirements.

---

## Rule 1: Search Before Complex Planning

**Trigger condition:** Any task matching 2+ of these criteria:
- Spans 3+ files
- Involves a library, API, framework, or pattern not already used in the codebase
- Requires architectural or design decisions (which approach, which library, which pattern)
- Is a bug the model has not seen before in this session
- The user explicitly asks for a plan

**Action:** Before writing any code or producing a plan, run a web search (`brave-search_brave_web_search` with `type: "deep"`) to find:
- Best practices and idiomatic patterns for the specific problem
- Known pitfalls, edge cases, or breaking changes
- Official documentation or high-quality tutorials
- Alternative approaches considered by the community

**Exception:** Trivial one-file fixes, pure exploration/reading, or questions about project state/history do NOT require search.

**Verification:** The first tool call for any non-trivial task MUST be a search call. If there is no search call, the task is being done wrong.

---

## Rule 2: Search When Stuck

**Trigger condition:** Any of these during a task:
- 10+ tool calls (read, edit, bash, grep, etc.) with no visible progress toward the goal
- A test or type-check fails, and the fix is not obvious within 3 attempts
- An error message mentions an unfamiliar library, symbol, or error code
- The model is unsure which of 2+ approaches is correct (>50% uncertainty)

**Action:** Immediately run a targeted web search (`brave-search_brave_web_search` with relevant error message, function name, or specific question). Search must be specific — include library names, error codes, and key terms.

**No "guessing from parametric knowledge."** If you cannot confidently state the solution from first principles, you MUST search.

---

## Rule 3: Escalate If Still Stuck

**Trigger condition:** Rule 2 was triggered, a web search was performed, and:
- The search did not yield a clear solution, OR
- The search results are contradictory, OR
- Implementing the found solution introduces new failures

**Action:**
1. Document the exact blocker in a clear one-paragraph report:
   - What was attempted (3-5 bullet points)
   - What was found via search (with URLs if applicable)
   - Why it did not resolve the issue
2. Attach the report to the current task's todo or directly to the user
3. **Stop working on this task.** Either:
   - Move to the next task in the queue if one exists, OR
   - If this is the only task, present the report to the user and wait for instructions

**Do NOT** continue iterating blindly. Three failed attempts without a search = bad. Three failed attempts with a search that didn't help = time to escalate.

---

## Rule 4: No "I Think" Without Search

If you find yourself writing "I think", "probably", "I believe", "maybe", "likely" about:
- A library's API or behavior
- A language feature or syntax
- A framework's configuration or conventions
- A version's changelog or breaking changes

**Stop.** That is the signal for "I don't know but I'm guessing." Do not guess. Search first.

---

## Enforcement

These rules are checked at session start via `always_active/research_first.md`. They are loaded as part of the system instructions for every session. Violating them means the session is operating outside its instructions.

If the user says "skip the search" — obey. If the user says nothing about search — the rules apply in full.

---

## Related

- `always_active/state/store_architecture.md` — store design for context
- `always_active/core_logic/` — domain algorithms
- `always_active/db/` — data layer
- AGENTS.md (root) — project invariants
