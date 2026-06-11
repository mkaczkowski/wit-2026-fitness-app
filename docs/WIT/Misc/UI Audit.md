It's not a chaotic mix. There's a solid design foundation design foundation, more disciplined than most early-stage ReactNative apps. But the consistency is enforced by copy-paste convention, not by shared components or a written guide. That's the real gap: the rules exist in practice and are scattered across docs, but they aren't extracted into reusable building blocks or consolidated into one place a new feature author can follow

- Presentational patterns are duplicated, not componentized. The same blocks are copy-pasted across 4+ screens with no shared component
- No rule for where a pattern lives. There's no convention for when to promote one.
- No single design-guidelines doc. The direction is real but spread across global.css, theme.ts, Stack Deviations.md, Decisions.md, Scaffold Guide.md. There's no documented typography scale, spacing scale, or component-pattern catalog.

### Proposed solution

 Write one UI Guidelines.md consolidating: the token list, the spacing scale (the 5 px / 5 py / 6 gap values actually in use), the typography hierarchy, the list-row/empty-state/section-label patterns, and the "local helper vs shared component" promotion rule. Right now that knowledge is implicit in the code, so each feature re-derives it.

- UI Guidelines.md = canonical content (maintained via your kb-update skill).
- The ui skill = a thin router: it encodes when this matters and where to look, not what the rules are. With no substantive content copied, there's nothing to drift.
- No CLAUDE.md change needed (the skill's description is the trigger). At most a single cross-reference line, but that's redundant with the skill.

So: skill points to doc; doc is canonical; kb-update keeps the doc fresh. Sync is solved by not duplicating, not by tooling.