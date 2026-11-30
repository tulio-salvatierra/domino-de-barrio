# Mixed-version rollout and rollback — saved version 26

Scope: source-only changes; no publication, no active character changes, no real owner storage mutations.

## Implemented

`assertReleaseTransition(previous, next, remainingClients)` in `lib/characters/release-compatibility.ts` validates explicit release manifests before rollout or rollback. Each manifest includes complete character history, active references, writer version, and retained minimum writer.

The preflight rejects missing historical revisions, changed immutable definitions, missing active legacy identities, a reduced writer floor, a writer below that floor, or a supplied remaining client that cannot read every retained revision. Object property ordering does not change revision identity. It validates parsed copies and does not mutate inputs or activate anything.

This is an explicit source-level preflight, not an automatic hosting deployment gate or a discovery system for connected browsers. The caller must supply accurate manifests and all client cohorts that must remain supported. An empty client list makes no assertion about old clients.

## Checks performed

Automated isolated manifests exercise:

1. Original revision-1 client rejects a release retaining revision 2.
2. A reader release retains revisions 1 and 2 while keeping revision 1 active.
3. Activation of revision 2 accepts the reader and activated cohorts.
4. Rollback selects revision 1 while both cohorts can still resolve revision 2 for existing table pins.
5. Rollback to the original history is rejected rather than losing revision 2.
6. Writer floor 2 rejects writer-1 cohorts and an attempted floor reset; rollback with compatible writer 2 and retained history succeeds.
7. Changed historical dialogue and missing legacy identities are rejected; inputs and actual active catalog stay unchanged.

Full test suite: 116 passed, zero failures. TypeScript and production build passed. Existing legacy IDs, gameplay and active revision-1 catalog remain unchanged.

## Remaining exact limits

- No actual simultaneous old/new compiled browser builds or hosting edge-cache cohorts were run in this pass. These are automated module-level release-manifest checks, building on prior two-tab browser tests; they are not evidence of a real hosted rollout.
- No deployment or hosted rollback was attempted because the user explicitly requested save without publishing. Hosting cache propagation, in-flight requests across deployment, and rollback against hosted room persistence therefore remain unverified.
- Builds predating the shared lock/writer protocol cannot be retroactively made cooperative. Closing/reloading those tabs is still required before incompatible storage changes. A release manifest cannot enforce that browser behavior.
- A character reader release must precede activation. Rolling back must retain all revisions ever pinned by live rooms and keep the storage writer floor. Reverting to an old source snapshot that lacks either contract is unsafe and now rejected when passed through this preflight.
- There is no approved live revision-2 character candidate in the active catalog. Revision 2 in these tests is synthetic and never activated in the application.
