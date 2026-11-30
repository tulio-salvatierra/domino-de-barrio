# Counterclockwise turn correction

User correction: turns should advance counterclockwise.

- Turn order is now 0 → 3 → 2 → 1 → 0 for plays, passes and server-controlled bots.
- New games, new deals and loaded online rooms advertise direction -1.
- Equal-pip winning partners after a block are resolved counterclockwise from the previous opener.
- Spanish turn indicator and rules now say Antihorario.
- Both-end play, team assignments and scoring remain as implemented in v15.

Validation: 74 automated tests, typecheck and build passed. Includes 200 simulated complete matches. Browser QA remains blocked by the previously observed browser security policy. Saved without production deployment.
