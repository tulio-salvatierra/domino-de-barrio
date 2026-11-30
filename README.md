# Dominó de Barrio

Playable Venezuelan partnership dominoes with a pixel-styled table, private four-seat rooms, standalone practice against three bots, and Slam + Taunt aura.

## Implementation

TypeScript rules engine (`lib/game.ts`), React controls and a small SVG board, and authoritative room API backed by Cloudflare D1. Online rooms use adaptive visible-tab polling (2 seconds while waiting, 4 on your turn, 5 in the lobby/results) rather than Phaser/Colyseus because the Sites deployment environment is Cloudflare Workers. Board tiles follow two fixed-slot winding arms anchored at the opening tile, with small hand-seeded angle variations. Doubles sit crosswise. Existing tiles stay fixed when another tile is played. Graphics and sound are drawn/generated locally; no image, font, or sound downloads are required.

Room writes use compare-and-swap revisions so simultaneous or duplicate moves cannot corrupt a hand. Random deals occur on the server. Each response includes only the requesting player's tiles until a hand is over. Player credentials are remembered in browser-local storage, with sessionStorage fallback, and are sent in authorization headers. Room state persists across server restarts. Private room codes are invite codes, not player credentials.

## Play

Practice immediately, or open a table, copy the invitation, and have each player join and select an empty seat. Seats 1/3 and 2/4 are partners. All four must be ready; the host starts. The host can fill vacant seats with bots. Select a valid tile and choose the left or right end if both fit. Slams and phrases are automatic. After a hand, any seated human may deal again or request a rematch. Turns always proceed counterclockwise.

## Rules

28 double-six tiles, 7 each, no drawing. First hand must open 6-6. Next hand opens with the player who went out, any tile. Turns always proceed counterclockwise (antihorario): seat indices 0 → 3 → 2 → 1 → 0. From your bottom seat, the order is the player on your right, your opposite partner, the player on your left, then you. Tiles may be played at either open end; choosing an end never changes the next player. Legal moves are mandatory; four consecutive passes trigger tranca. Going out wins and scores only opponent remaining dots. Tranca uses team totals; the lower team wins and scores opponent dots. A tie scores zero and preserves the opener. Winning tranca opener is the lowest individual total on the winning team; tied partners are ordered after the previous opener counterclockwise. First team to reach at least 100 wins.

Aura: one rewarded slam per player per hand, +1 immediately; +3 extra if that team wins; a winning last-tile slam earns +5 extra instead of +3. Earlier slam followed by an ordinary finish earns only +3 extra. Aura remains separate from match points and resets on a rematch.

## Validation

`node --test tests/game.test.mjs tests/layout.test.mjs` runs rules and SQLite-backed API tests, 200 simulated complete matches, privacy checks, and a concurrent-move conflict test. Layout checks exercise 2,000 full chains for bounds and non-adjacent overlap, plus stable placement when tiles are added at either end. Presentation regressions cover batched bot/pass events, blocked controls, stale responses, scoring and private-hand projection.

`node node_modules/typescript/bin/tsc --noEmit` checks types.

Build using the Sites helper; D1 migration is in `drizzle/`.

## First-version limitations

Site access is owner-private by default, so invitations only work for visitors granted Site access. Remembered browser-local seat credentials support reload/reopen recovery; storage clearing or another device does not recover a private seat by nickname. An absent human keeps their seat and credentials. After 60 seconds without that player's heartbeat and without a room mutation, another seated player's request can advance the absent turn. Humans with a visible, connected table have no thinking deadline. Consecutive bots/passes are committed server-side; the host's browser is not required. When every browser is closed, the room resumes on the next authenticated request. Practice is device-local and resets on refresh. There is no in-app chat, partner signaling, public matchmaking, persistent aura cosmetics, or cross-match profile yet. Browser visual QA was subsequently completed at desktop and 390px phone widths. Table tiles render as native SVG elements rather than relying on a Canvas painting effect.

## Presentation pass

The playable table now includes a compressed pixel-art courtyard background (about 478 KB), layered wooden table and racks, four distinct SVG pixel characters, idle/blink/thinking/confident/win/loss reactions, staggered hand dealing, directional tile entry, heavier slam animation, impact particles and aura popup, seat-specific speech bubbles, score animation, point awards, result celebrations, and revealed hands. Synthesized short sounds distinguish selection, deal, tile placement, slam, pass, wins and losses without downloading audio. Sound has an explicit toggle; system reduced-motion preferences disable movement and particles. The board camera stays centered on the opening tile and expands symmetrically only as needed; both arms retain their existing tile positions.

No rules, room access, or invitation functionality changed during this pass. Invitation improvements remain deferred. Browser QA covers desktop and a 390px phone iframe, including normal placement, slam + aura, and pass controls.

## Adult parody cast and courtyard effects

Four selectable fictional archetypes (El Showman, La Jefa, El Vocero, El Mandamás) have reference-inspired pixel costumes, seated bodies, reaching/slamming arms, and separate original explicit dialogue. These are not identified people or attributed quotations. Spanish speech uses an available browser voice, never a cloned voice. SONIDO, VOZ and BARRIO controls mute audio, spoken dialogue, or background gags independently.

Slams build in a match from sparks to fire to thunder. Repeats are cosmetic: only the first slam per player per hand awards +1 aura; the existing winning +3 / first-slam-finisher +5 bonuses remain separate from the domino score. The match-wide effect count resets on rematch. The neighborhood occasionally shows a cartoon TV theft or blackout with captions. Reduced-motion mode removes intensive effects. All visuals use SVG/CSS and synthesized audio; no additional runtime packages or downloaded audio.

Language context: ASALE entries for [chalequear](https://www.asale.org/damer/chalequear) and [gafo](https://www.asale.org/damer/gafo), plus the description of domino-table teasing in [HispanosPress](https://www.hispanospress.com/domino-juego-popular-venezuela/). Dialogue is newly written parody rather than researched biographical speech.

## Detailed cast rendition (v2)
Approved generated artwork now replaces the small SVG figures everywhere, including the selector, lobby, welcome cast and table. A shared 389 KB transparent WebP atlas is framed into four sprites, keeping idle, thinking, lean/drop, slam, celebration and frustration motions in CSS. The Showman is flamboyant, La Jefa has a possessed horror appearance, El Vocero retains his design, and El Mandamás is an intentional Maduro caricature. These are animated illustrations rather than independent frame-by-frame facial/limb rigs.

## Invitations and guest teams

New rooms choose `duo` (host + invited opposite partner versus two prefilled bots) or `four` (four humans). Partner links use `?room=CODE&invite=partner`, rival links use `invite=rivals`. Seat assignment is validated on the server, partner first and opposite the host; specified modes cannot swap seats or add the wrong kind of player. Ready checks prevent starting incomplete tables. Existing rooms remain compatible. Invitation links contain only the room code and role, never player tokens. Guest player tokens are remembered in browser-local storage with tab storage fallback, so reload/reopen can recover a seat without a game account. If durable storage is unavailable, closing the tab can lose that credential.

The invite panel offers WhatsApp, SMS, copy link, and native device sharing. Clicking a destination opens a compose flow; the player chooses recipients and sends. Site hosting access is independent of game room access: owner-private hosting must be changed to public before outside guests can open these links without a ChatGPT account. Public hosting does not publish private player hands or session tokens.

## Staging and owner activity dashboard

`main` is the public production source. Dashboard/presence work is developed on `staging`; do not publish it to production until explicitly promoted. A Git staging branch is not a separately hosted preview. Keep any staging database separate from the production database.

The owner-only `/admin` page and `/api/admin/stats` require dispatch-verified ChatGPT identity and authorize the owner's email server-side. Public gameplay stays anonymous. Metrics include online human seats, active unfinished tables, and started/completed matches by America/Chicago day. Connections expire after 45 seconds; visible game tabs poll, with database heartbeats throttled to at most one update per seat per 15 seconds. One person in two rooms counts twice; bots and local practice are excluded. Daily counters start from installation, commit with successful room revisions, survive rematches, and are omitted from player views. The dashboard never returns hands or tokens. Apply the generated presence migration when deploying this branch. The public production database has not been migrated by local QA.

## Shared table notifications (staging)

Online tables compare server-authoritative room snapshots to display joining, ready/not-ready, everyone-ready, start/new-hand/rematch, finish and closure notices. Identical or older revisions do not repeat notices. A persistent banner keeps the current waiting/ready/playing/closed state visible after short toasts expire. Notifications are polite live regions, dismissible, bounded to three, expire after 6.5 seconds, and respect reduced motion. Recovery notices distinguish reconnection from a closed table. A revision-checked host-only close action changes the shared room to `closed`, disables joining/playing and hides private hands. Closure is not recorded as a completed match. Leaving a browser tab does not close the table. Synchronization uses the existing visible-tab polling, not WebSockets; updates usually appear on the next poll.

Invite links now open a dedicated join screen: room code, name/character selection and a primary UNIRME A LA MESA / JOIN TABLE action. It joins the existing room and its shared lobby. Creating another room requires choosing the separate "QUIERO ABRIR OTRA MESA" flow; invitation role is retained on the join request. The normal home screen also offers a manual code-based UNIRME button.

## Turn order and readable pacing

The authoritative rule is always **counterclockwise / antihorario**, for human plays, bots, passes and tied tranca opener selection. From the seat-0 perspective: seat 0 (bottom) → seat 3 (right) → seat 2 (opposite partner) → seat 1 (left) → seat 0. Other players see the same rotation relative to their own seat. The server checks the acting seat and optimistic revision before changing the board. No effect or tile-end choice changes that order.

Online responses can contain multiple already committed bot moves or forced passes. The client presents each event in chronological order, revealing that event's board, hand counts and own-hand change together. A play remains visible for 2.6 seconds, a pass for 1.8 seconds, and a new deal for 1.6 seconds. Practice bots think for another second after presentation settles. Newer snapshots queue behind the current beat; stale responses cannot rewind the table. The next human's controls, final score and result wait until preceding events finish. Backlogs are never sped up. Reconnecting to a current snapshot does not replay an entire old hand.

This is readable presentation, not a server stopwatch or a new human turn deadline. While the table is visible and connected, take time to inspect the table, remember plays and plan. A player unable to play passes automatically, with a visible pass beat. Reduced motion keeps the same observation time. The server still validates moves and progresses bots independently of the host. Runtime authority remains separate from the displayed animation.

Current implementation and verification: [turn pacing review](docs/releases/turn-pacing-review.md). Earlier release/audit documents are historical snapshots, not competing rules.
