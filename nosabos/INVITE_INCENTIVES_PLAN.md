# Invite Incentives & Cross-App Pass Plan

## Purpose

This document records the product discovery conversation, design decisions, abuse-prevention analysis, and technical implementation plan for **Guest Passes & Referral Rewards** across **Piyali** (`nosabo-30dcb`) and **Robots Building Education** (`embedded-sunset` / `https://robotsbuildingeducation.com`).

The goal is to create a low-friction, high-trust sharing loop tied to a user's first meaningful win in the app—without weakening Patreon monetization, opening infinite-free-access exploits, or coupling the two Firebase projects together at runtime.

---

## Part 1: Conversation Record, Insights, and Agreements

> **Changed 2026-12-27 (user decision):** on Piyali the reward is earned with a **whole Daily Focus set**, not one task, for the learner's own 15 days + 3 codes and for the bonus of whoever invited them. It is a more committed action, a better conversion signal, and the first set introduces the app's features. Older mentions of a "1st Daily Focus task" below are the original discussion. Accounts made before 2026-12-27 13:00 UTC keep the one-task rule, and reaching 300 XP still earns it. Rule: `src/utils/starterPassHistory.js`.

### Initial Goal
Find a natural way to encourage learners to share Piyali:
- Completing the first task in **Daily Focus** awards free access plus one or more single-use invite codes to share with friends.
- Submitting a valid invite code permanently consumes/locks that code and bypasses the `/subscribe` paywall.

### Key Questions, Insights, and Decisions

#### 1. Immediate reward vs. referral-gated reward
- **Question:** Should completing the first Daily Focus task immediately award a full free month *and* invite codes?
- **Insight:**
  - Triggering at the **first Daily Focus task** is an ideal moment—peak emotional delight after a real product win, not during onboarding or at a paywall.
  - However, giving a full free month *before* sharing satisfies the user's immediate goal ("keep using the app for free"), leaving very little urgency to actually send the codes.
  - Conversely, gating *all* reward strictly on a friend acting can feel discouraging when someone puts in effort and doesn't have a friend ready right away.
  - Comparing pure two-sided unlock vs. a hybrid **"small taste + share to upgrade"** loop:
    - **Pure two-sided** maximizes immediate urgency to share (leveraging the existing `300 XP` free buffer).
    - **Small immediate win + share to extend** gives the user a rewarding instant payoff that doesn't depend on anyone else, while still giving a strong reason to share passes for full free months.
- **Agreement:** Adopt the **small immediate win + share to extend** model:
  - Completing the first Daily Focus task awards an immediate **7–14 day starter pass** (default recommendation: **7 days**) plus **2–3 single-use Guest Passes**.
  - Each friend who redeems a pass **and** hits the activation milestone adds **+30 days** to the inviter's free access, up to a lifetime cap (e.g. **2–3 months total**).

#### 2. Time-boxed access vs. permanently hiding `/subscribe`
- **Question:** Should redeeming an invite code hide `/subscribe` forever?
- **Insight:**
  - Currently `/subscribe` triggers once `subscriptionXp >= 300 && !subscriptionVerified` (`src/App.jsx`).
  - Permanently hiding `/subscribe` would both give away access forever to high-intent users and create uncapped ongoing AI/voice API costs (Gemini Live, OpenAI Realtime, LLM proxy endpoints in `functions/index.js`).
- **Agreement:** Redeemed codes grant a **fixed timed window** (e.g. **14 or 30 days** of full access bypassing the `300 XP` gate), with a clear remaining-time indicator in Settings/Subscription so `/subscribe` is never a surprise when the pass expires.

#### 3. Preventing infinite free access via alt accounts (`npub` farming)
- **Question:** Since Piyali accounts are free local Nostr keypairs (`npub`/`nsec`), can a user spin up new accounts, generate codes, and keep feeding them into their original account for infinite free access?
- **Insight:** Three distinct abuse paths exist, and each has a clean, low-friction boundary:
  1. **Alt-to-main inbound code stacking:** Create alt B → earn codes → redeem on main A repeatedly.
     - *Closure:* Enforce strictly **new-account-only** Guest Pass redemption (or at most **1 redeemed Guest Pass per `npub`, ever**). Once an `npub` has claimed its starter pass or redeemed one Guest Pass, it can never redeem another.
  2. **Main-to-alt outbound self-farming:** Send main A's own 2–3 codes to fake alts B, C, D to farm months for A.
     - *Closure:* Hard lifetime cap on minted passes (2–3 once per `npub`) and lifetime earned referral months (2–3 max per `npub`), combined with same-device hashing, privacy-preserving IP-hash rate limits, and a real friend activation milestone (not just a page click).
  3. **Throwing away `npub` every 7–14 days to restart fresh:**
     - *Insight & Agreement:* Because language learning value lives in persistent progression (skill tree, SRS flashcard memory, ELO score, Companion memory/repairs, streaks, Learning Teams), restarting every week traps the user as a permanent beginner. Product lock-in naturally discourages this without needing email/phone friction, especially when the starter win is kept around **7 days**.
  4. **Client-side Firestore tampering:**
     - *Closure:* `/users/{npub}` is client-writable in `firestore.rules`, so pass state must **never** live inside `/users/{npub}` as the source of truth. All pass and invite-code mutations live in server-only root Firestore collections behind Cloud Functions verified with signed Nostr proofs (`kind 27235`, mirroring `functions/patreon.js`).

#### 4. Copyable invite codes + auto-unlock invite links
- **Question:** Isn't an invite code just something the backend generates that users copy and send—and can an invite link auto-unlock access for a smoother new-user experience?
- **Insight:**
  - Yes: the backend generates short, high-entropy human-readable codes (e.g. `PIY-7K4M-9X2P`) stored in Firestore, and users can copy/send either the raw code or a shareable link (`https://piyali.app/?invite=PIY-7K4M-9X2P`) wrapping that exact code.
  - **Critical guardrail:** Never redeem/burn the code on initial page load! Messaging link-preview crawlers (iMessage, WhatsApp, Discord) and quick-bounce visitors would waste single-use codes.
  - Instead: stash `?invite=...` into `localStorage` on arrival, strip the query param from the URL, optionally call a **read-only preview endpoint** to show a warm welcome banner during onboarding, and **auto-redeem** as soon as onboarding completes and the user's `npub` exists.
  - Keep a manual **"Have an invite code?"** input on `/subscribe` and in Settings as a safety net (especially when mobile users open a link in an in-app browser like Instagram/WhatsApp and then switch to Safari or install the PWA).

#### 5. Cross-platform sharing with `robotsbuildingeducation.com` (`embedded-sunset`) via Nostr
- **Question:** Can this benefit also unlock access on `robotsbuildingeducation.com` (hosted on Firebase project `embedded-sunset`, separate from Piyali's `nosabo-30dcb`) since users share the same `npub`/`nsec`—and can Nostr handle cross-app sharing so RBE doesn't feel secondary or depend on Piyali's uptime?
- **Insight:**
  - Having one Firebase project call the other at runtime works, *but* makes RBE feel coupled to Piyali's availability.
  - **Nostr solves portable access cleanly**, while **Firestore solves atomic single-use code burning**:
    - Both `nosabo-30dcb` and `embedded-sunset` share one backend signing key (`PASS_ISSUER_NSEC`), and both apps trust its public key (`PASS_ISSUER_NPUB`).
    - Whenever *either* backend grants or extends free access, it signs a parameterized replaceable Nostr event (`kind 30078`) asserting the user's pass state (`expiresAt`, `starterClaimed`, `inviteRedeemed`, `referralCredits`) and publishes it to the shared relay set (`wss://relay.ditto.pub`, `wss://relay.primal.net`, `wss://nos.lol`).
    - No user can forge or overwrite the event because only your backends hold `PASS_ISSUER_NSEC`.
    - Each app burns its own prefixed single-use codes atomically in its own Firestore (`PIY-XXXX-XXXX` in `nosabo-30dcb`, `RBE-XXXX-XXXX` in `embedded-sunset`), then publishes the signed Nostr pass event—immediately unlocking **both** apps with zero cross-project runtime dependency for access checks.
    - Someone who visits `robotsbuildingeducation.com` first gets the exact same first-class experience (starter pass + `RBE-` Guest Passes + Nostr pass carrying over to Piyali).
  - **Accepted tradeoff:** Nostr relays are eventually consistent; a simultaneous race across both apps during a relay hiccup could at worst grant one extra starter week once, while per-project Firestore caps still make infinite free access impossible.

#### 6. Exact unlock timing & pre-empting rewards during onboarding
- **Question:** At what exact moments do the inviter and the invited friend receive their unlocks, and should users be told about these rewards upfront?
- **Insights & Agreements:**
  - **Lock in "Instant Gift" for invited friends:** When an invited friend finishes onboarding via an invite link (or submits a code), their free pass unlocks **immediately** (no waiting). Then, when they complete their first Daily Focus task (or RBE tutorial), **two** things unlock at once:
    1. The **original inviter** is awarded their referral bonus days (`max(now, currentExpiration) + bonus`), and
    2. The **invited friend** unlocks their **own 3 Guest Passes** to share.
  - **Pre-empt during onboarding for BOTH paths (early participation signal):**
    - **Regular / originating users (no invite link):** Onboarding displays a **hint modal** letting them know upfront that finishing their first Daily Focus (or RBE tutorial) unlocks an immediate free pass (7–14 days across Piyali & RBE) plus 3 Guest Passes to share with friends for even more free time.
    - **Invited users (`?invite=CODE`):** Onboarding displays the **invited version of the hint modal**: their instant gift pass unlocks as soon as setup finishes, and completing their first Daily Focus (or RBE tutorial) rewards their friend and unlocks 3 Guest Passes of their own.
  - Giving users this signal during onboarding turns the incentive from a hidden surprise into an active motivator to finish their first Daily Focus session.

---

### Exact Unlock Timeline

#### Originating User (Person A — regular link)
1. **During onboarding:** Sees the **Reward Hint Modal** previewing the starter pass + 3 Guest Passes waiting after their first Daily Focus / RBE tutorial.
2. **Finishes onboarding:** Uses the normal free buffer (`300 XP` on Piyali). No pass yet.
3. **Completes a whole Daily Focus set / RBE tutorial → UNLOCK #1 for A:**
   - Immediately gets their **starter pass** (e.g. `7–14 days` free across Piyali + RBE).
   - Immediately gets **3 single-use Guest Passes** to share.
4. **Sends Pass #1 to Friend B:** Nothing unlocks for A yet while B is browsing/onboarding.
5. **Friend B completes a whole Daily Focus set / RBE tutorial → UNLOCK #2 for A:**
   - A automatically gets their **referral bonus** (`+14` or `+30 days`) added onto `max(now, currentExpiration)` (unlocks A even if A's starter pass already expired and A was on `/subscribe`).
   - Pass #1 flips from `Claimed` → `Credited`. Repeats for Passes #2 and #3 up to the lifetime cap.

#### Invited Friend (Person B — `?invite=CODE` link or manual code)
1. **Opens A's invite link:** Code is stashed locally (**not burned yet**); read-only `/preview` validates it.
2. **During onboarding:** Sees the **Invited Hint Modal** explaining their instant gift pass unlocks as soon as setup finishes, and finishing their 1st Daily Focus / RBE tutorial rewards their friend + unlocks 3 Guest Passes for them too.
3. **Finishes onboarding** *(or submits code on `/subscribe`)* **→ UNLOCK #1 for B (Instant Gift):**
   - Code burns atomically in Firestore (`status: "redeemed"`).
   - B **immediately** receives their friend pass (replaces the smaller starter pass; no double-stacking).
4. **Completes a whole Daily Focus set / RBE tutorial → TWO unlocks fire at once:**
   - **UNLOCK #2 for A:** Person A receives their referral bonus days.
   - **UNLOCK #2 for B:** Person B unlocks their **own 3 Guest Passes** to invite others.

---

### Summary of Agreed Mechanics (Configurable Defaults)

| Parameter | Recommended Default | Notes |
| --- | --- | --- |
| Onboarding priming | Hint modal for **both** regular and invited users | Early signal to incentivize finishing first Daily Focus / RBE tutorial |
| Starter win trigger (Piyali / RBE) | Complete a whole Daily Focus set (or reach 300 XP) / RBE tutorial | Immediate reward for originating users |
| Starter win duration | `7 days` (tunable to `14 days`) | Independent of whether friends join |
| Guest Passes minted per user | `3` single-use codes | Minted once per `npub` lifetime (`PIY-` on Piyali, `RBE-` on RBE) |
| Invited friend unlock timing | **Instant gift** upon finishing onboarding | Replaces the 7-day starter win; friend's own 3 passes unlock after a whole set/tutorial |
| Invited friend pass duration | `30 days` (tunable to `14 days`) | Feels like a VIP gift from a friend |
| Inviter reward per activated friend | `+30 days` (tunable to `14 days`) | Added to `max(now, currentFreeAccessUntil)` when friend completes activation milestone |
| Lifetime earned referral cap | `3` friend bonuses max | Hard ceiling per `npub` |
| Friend activation milestone | Complete a whole Daily Focus set (or RBE tutorial) | Unlocks inviter's bonus + friend's own 3 Guest Passes |
| Guest Pass eligibility | New accounts (`!starterClaimed && !inviteRedeemed`) | Blocks alt-to-main stacking completely |
| Unused invite code TTL | `60 days` | Prevents stale codes lingering indefinitely |
| Patreon subscriber gift (built 2026-12-23) | `3` Guest Passes now + `15 days` saved | Worded as a subscriber gift, not an incentive. Saved days start when the subscription ends; each friend's bonus is added to them |
| Accounts from before Guest Passes (built 2026-12-23) | Same starter reward on next open | Piyali: 300+ XP, or any focus task or lesson (accounts made before 2026-12-27). RBE: past the tutorial. Members get the subscriber gift instead |

---

## Part 2: Architecture & Security Model

### High-Level Architecture

```mermaid
flowchart LR
  subgraph Piyali["Piyali (Firebase: nosabo-30dcb)"]
    PUI["Piyali Web/PWA"] --> PAPI["/api/passes/** (invitePasses Fn)"]
    PAPI --> PFS["Firestore (inviteCodes PIY-*, accessGrants)"]
  end

  subgraph RBE["Robots Building Education (Firebase: embedded-sunset)"]
    RUI["RBE Web App"] --> RAPI["/api/passes/** (invitePasses Fn)"]
    RAPI --> RFS["Firestore (inviteCodes RBE-*, accessGrants)"]
  end

  subgraph Nostr["Public Nostr Relays"]
    REL["relay.ditto.pub / relay.primal.net / nos.lol"]
  end

  PAPI -->|"Sign kind 30078 w/ PASS_ISSUER_NSEC"| REL
  RAPI -->|"Sign kind 30078 w/ PASS_ISSUER_NSEC"| REL
  REL -->|"Verify PASS_ISSUER_NPUB signature"| PUI
  REL -->|"Verify PASS_ISSUER_NPUB signature"| RUI
  REL -->|"Read latest pass state"| PAPI
  REL -->|"Read latest pass state"| RAPI
```

### Invite Link Auto-Unlock Sequence

```mermaid
sequenceDiagram
  participant Friend as Friend Browser
  participant App as Piyali Frontend
  participant API as /api/passes (Cloud Function)
  participant DB as Firestore (Server-Only)
  participant Relays as Nostr Relays

  Friend->>App: Opens https://piyali.app/?invite=PIY-7K4M-9X2P
  App->>App: Store pendingInviteCode in localStorage & strip ?invite from URL
  App->>API: GET /api/passes/preview?code=PIY-7K4M-9X2P (read-only, does NOT burn)
  API->>DB: Read inviteCodes/PIY-7K4M-9X2P
  API-->>App: { valid: true, rewardDays: 30 }
  App-->>Friend: Show onboarding banner ("You've been gifted 1 free month")

  Friend->>App: Completes onboarding (npub created)
  App->>API: POST /api/passes/challenge { npub, action: "redeem" }
  API-->>App: { challengeId, eventTemplate }
  App->>App: Sign kind 27235 proof with user's nsec / NIP-07
  App->>API: POST /api/passes/redeem { challengeId, signedEvent, code, deviceIdHash }
  API->>DB: Transaction: verify active + eligible, burn code, set freeAccessUntil (+30d)
  API->>Relays: Publish signed kind 30078 pass event (PASS_ISSUER_NSEC)
  API-->>App: { freeAccessUntil, signedPassEvent }
  App->>App: Clear pendingInviteCode, cache signedPassEvent, bypass /subscribe
```

### Nostr Signed Pass Event Specification (`kind 30078`)

Both Firebase projects share **one** issuer keypair:
- Secret (Secret Manager on both `nosabo-30dcb` and `embedded-sunset`): `PASS_ISSUER_NSEC`
- Public config (safe in frontend env & backend config): `PASS_ISSUER_NPUB` / `PASS_ISSUER_HEX`

Event shape:
```json
{
  "kind": 30078,
  "pubkey": "<PASS_ISSUER_HEX>",
  "created_at": 1766100000,
  "tags": [
    ["d", "rbe-access-pass:<sha256('rbe-access-pass:' + userHex)>"],
    ["t", "rbe-access-pass"],
    ["v", "1"]
  ],
  "content": "{\"v\":1,\"sub\":\"<sha256('rbe-access-pass:' + userHex)>\",\"expiresAtMs\":1768692000000,\"starterClaimed\":false,\"inviteRedeemed\":true,\"referralCredits\":0,\"source\":\"invite\",\"updatedBy\":\"piyali\"}"
}
```

Key design properties:
1. **Unforgeable:** Both frontends and backends strictly require `event.pubkey === PASS_ISSUER_HEX`, `event.kind === 30078`, valid Schnorr signature via `verifyEvent(event)`, and `d === "rbe-access-pass:" + expectedSubHash` (matching the signed-in user's `npub` hex).
2. **Privacy-preserving:** Raw user `npub`/`p` tags are **not** published on public relays. Only someone who already knows `userHex` can compute `sha256("rbe-access-pass:" + userHex)` to query that user's pass.
3. **Never exposes unredeemed codes:** Active invite codes exist **only** in server-only Firestore and are returned **only** to their authenticated issuer over HTTPS.
4. **Monotonic merging:** Before publishing an updated `kind 30078` event, the backend merges local Firestore state with the latest verified relay event:
   - `expiresAtMs = Math.max(local.expiresAtMs, relay.expiresAtMs, newGrantExpiresAtMs)`
   - `starterClaimed = Boolean(local.starterClaimed || relay.starterClaimed)`
   - `inviteRedeemed = Boolean(local.inviteRedeemed || relay.inviteRedeemed)`
   - `referralCredits = Math.max(local.referralCredits, relay.referralCredits)`
5. **Relay resilience (matching existing codebase lessons):**
   - Use the proven relay list (`wss://relay.ditto.pub`, `wss://relay.primal.net`, `wss://nos.lol`) with strict per-operation timeouts (`3000ms` connect/query budget, `Promise.allSettled` on publish—succeed if at least 1 relay accepts, matching `src/utils/learningTeams.js` and `src/hooks/useDecentralizedIdentity.js`).
   - Always return the raw `signedPassEvent` directly in the HTTP response and cache it in `localStorage` keyed by `npub`, so even if all relays are unreachable temporarily, the user retains verified access on that device.

### Security & Anti-Abuse Threat Matrix

| Threat | Defense |
| --- | --- |
| Alt account feeds codes into main account repeatedly | `redeem` rejects if `inviteRedeemed === true` OR `starterClaimed === true` (strict new-account-only rule) |
| Main account farms fake alts using its own codes | Hard lifetime cap of `3` passes minted and `3` referral months credited per `npub`, plus same-`deviceHash` block, per-IP-hash credit cooldown (`max 1 / 24h`, `max 2 / 30d`), and activation milestone |
| Double-redemption race on same code | Firestore `runTransaction` atomically checks `status === "active"` and transitions to `"redeemed"` |
| Link preview bot or bounce burns single-use code | `?invite=CODE` is stashed client-side; only read-only `/preview` runs on load; `/redeem` runs post-onboarding |
| User edits `/users/{npub}` or `localStorage` | Source of truth is server-only root Firestore collections (denied by `firestore.rules`) + `PASS_ISSUER_NSEC`-signed Nostr event |
| User forges a `kind 30078` Nostr event | Client & server verify `event.pubkey === PASS_ISSUER_HEX` and `verifyEvent(event)` |
| Guessing valid invite codes | 8-character Crockford-Base32 alphabet (`23456789ABCDEFGHJKMNPQRSTUVWXYZ`, ~40 bits entropy) + IP-hash rate limit on `/preview` and `/redeem` |
| Cross-app double-dipping (Piyali + RBE) | Each backend queries the latest `PASS_ISSUER_HEX` Nostr event before granting a starter pass or redeeming a code |

---

## Part 3: Backend Implementation Plan (`nosabo-30dcb` / Piyali)

### 1. Firestore Collections (Server-Only)

No changes needed to `firestore.rules`—the existing catch-all deny rule (`match /{document=**} { allow read, write: if false; }`) already blocks all client access to root collections.

1. **`passProofChallenges/{challengeId}`** (TTL: 5 minutes)
   - Mirrors `patreonLinkChallenges` in `functions/patreon.js`.
   - Fields: `npub`, `pubkeyHex`, `action`, `challenge`, `createdAtMs`, `expiresAtMs`, `usedAtMs`.

2. **`accessGrants/{npubHash}`** (`npubHash = sha256(npub)`)
   - Fields:
     - `npub`, `pubkeyHex`
     - `starterClaimedAtMs`: `number | null`
     - `redeemedInviteCode`: `string | null`
     - `redeemedFromApp`: `"piyali" | "rbe" | null`
     - `referredByNpub`: `string | null`
     - `referralActivatedAtMs`: `number | null`
     - `referralCreditsCount`: `number` (`0..MAX_REFERRAL_CREDITS`)
     - `passesMinted`: `boolean`
     - `passCodes`: `string[]` (the user's own issued codes so `/status` can display them + status)
     - `freeAccessUntilMs`: `number`
     - `accessSource`: `"starter" | "invite" | "referral" | null`
     - `deviceHash`: `string`
     - `lastSignedPassEvent`: `object | null`
     - `updatedAtMs`: `number`

3. **`inviteCodes/{code}`** (e.g. `PIY-7K4M-9X2P`)
   - Fields:
     - `code`, `app`: `"piyali"`
     - `issuerNpub`, `issuerNpubHash`, `issuerDeviceHash`, `issuerIpHash`
     - `status`: `"active" | "redeemed" | "credited" | "expired" | "revoked"`
     - `createdAtMs`, `expiresAtMs` (`+60 days`)
     - `redeemedByNpub`, `redeemedByNpubHash`, `redeemedAtMs`, `redeemerDeviceHash`, `redeemerIpHash`
     - `creditedAtMs`: `number | null`
     - `creditBlockedReason`: `string | null` (e.g. `"same_device"`, `"ip_rate_limit"`, `"issuer_cap_reached"` — audit trail without breaking the friend's pass!)

4. **`passRateLimits/{bucketKey}`**
   - Tracks IP-hash windows for `/preview`, `/redeem`, and referral credit payouts (`credit:<ipHash>:<dayKey>` / `<monthKey>`).

### 2. Cloud Function Module & Secrets

- **New backend files:**
  - `functions/passes.js` — pure handler factory `createPassesHandler({ db, logger, getConfig, relayClient })` (dependency-injected for fast deterministic unit tests, matching `functions/patreon.js`).
  - `functions/passesNostr.js` — signs, verifies, queries, and publishes `kind 30078` pass events using `nostr-tools` (already installed in `functions/package.json`, Node 22 runtime has native `WebSocket`).
  - `functions/passes.test.js` — full `node --test` unit test suite.
- **Secrets to configure (Secret Manager):**
  - `PASS_ISSUER_NSEC` (shared between `nosabo-30dcb` and `embedded-sunset`)
  - `PASS_HASH_SALT` (per-project secret for IP/device hashing)
- **Environment variables:**
  - `PASS_APP_ID=piyali` (`rbe` on `embedded-sunset`)
  - `PASS_CODE_PREFIX=PIY` (`RBE` on `embedded-sunset`)
  - `PASS_ISSUER_NPUB=npub1...`
  - `PASS_STARTER_DAYS=7`
  - `PASS_INVITE_DAYS=30`
  - `PASS_REFERRAL_BONUS_DAYS=30`
  - `PASS_MAX_ISSUED_CODES=3`
  - `PASS_MAX_REFERRAL_CREDITS=3`
  - `PASS_CODE_TTL_DAYS=60`
  - `PASS_RELAYS=wss://relay.ditto.pub,wss://relay.primal.net,wss://nos.lol`
  - `PASS_PARTNER_URL=https://robotsbuildingeducation.com/api/passes` (`https://piyali.app/api/passes` on `embedded-sunset`)
- **Exports & Hosting rewrites:**
  - Export `exports.invitePasses = onRequest(...)` in `functions/index.js`.
  - Add rewrite in `firebase.json` (before the catch-all `**` rewrite):
    ```json
    {
      "source": "/api/passes/**",
      "function": { "region": "us-central1", "functionId": "invitePasses" }
    }
    ```

### 3. API Endpoints (`/api/passes/**`)

All mutating endpoints verify a fresh signed Nostr challenge (`kind 27235`) matching the caller's `npub`.

| Endpoint | Method | Auth | Behavior |
| --- | --- | --- | --- |
| `/api/passes/challenge` | `POST` | None | Issues a 5-min single-use Nostr signing challenge for `{ npub, action }`. |
| `/api/passes/preview` | `GET` | Rate-limited | Read-only check for `?code=PIY-...`. Returns `{ valid, reason?, rewardDays, app }`. Never mutates code state. |
| `/api/passes/status` | `POST` | Signed Nostr proof (or `GET` with `X-Piyali-Npub` read-only for pass status + `POST` for listing own codes) | Merges local `accessGrants/{npubHash}` with latest verified Nostr `kind 30078` pass event. Returns `{ serverNowMs, freeAccessActive, freeAccessUntilMs, accessSource, starterClaimed, inviteRedeemed, referralCreditsCount, maxReferralCredits, passes: [{ code, status, expiresAtMs, redeemedAtMs, creditedAtMs }], signedPassEvent }`. |
| `/api/passes/claim-starter` | `POST` | Signed Nostr proof | Checks Nostr relay + Firestore that neither `starterClaimed` nor `inviteRedeemed` is set. In a Firestore transaction: sets `starterClaimedAtMs`, grants `freeAccessUntilMs = now + PASS_STARTER_DAYS`, mints `3` `PIY-` codes, and publishes signed `kind 30078` pass event. Idempotent if already claimed. |
| `/api/passes/redeem` | `POST` | Signed Nostr proof | Accepts `{ code, deviceHash }`. Normalizes code (`trim().toUpperCase()`). If prefix belongs to peer app (e.g. `RBE-` pasted on Piyali) and peer forwarding is configured, forwards atomically; otherwise runs local Firestore transaction: checks code `"active"` & unexpired, `issuerNpub !== redeemerNpub`, and redeemer has `!starterClaimed && !inviteRedeemed` (checked against Firestore + latest Nostr pass). Burns code (`status: "redeemed"`), sets redeemer `freeAccessUntilMs = now + PASS_INVITE_DAYS`, publishes signed `kind 30078` event, returns updated pass + `signedPassEvent`. |
| `/api/passes/activate` | `POST` | Signed Nostr proof | Called once when an invited user finishes the activation milestone (e.g. 1st full Daily Focus plate). Transactionally verifies `redeemedInviteCode` exists with `status === "redeemed"`: transitions code to `"credited"`, mints the friend's own `3` `PIY-` codes so they can invite others, and—if `redeemerDeviceHash !== issuerDeviceHash`, IP-hash credit rate limit passes, and `issuer.referralCreditsCount < PASS_MAX_REFERRAL_CREDITS`—extends `issuer.freeAccessUntilMs = max(now, issuer.freeAccessUntilMs) + 30d`, increments `issuer.referralCreditsCount`, and republishes **both** users' signed `kind 30078` pass events. |
| `/api/passes/partner-activate` | `POST` | HMAC signed by the other app's backend (key derived from `PASS_ISSUER_NSEC`) | Lets a friend invited on one app finish the milestone on the other. The app where the friend finished sends `{ npub, ip, sentAtMs, signature }`; the app that holds the code credits the inviter with its usual transaction and limits, and answers which app owes the friend their `3` codes. Only that app mints them, and repeating the call gives the same answer, so a lost reply is safe to retry. The address comes from `PASS_PARTNER_URL`. |
| `/api/passes/partner-preview` | `POST` | Same HMAC, one signature per question | Read-only: tells the other app whether a code made here can be used. |
| `/api/passes/partner-redeem` | `POST` | Same HMAC | Uses a code made here for a friend who typed it on the other app (`PIY-` on Robots, `RBE-` on Piyali). The app that made the code burns it with its usual checks and answers with the signed pass; the other app stores that pass. Finishing there then goes through `partner-activate`. Refusals (used, expired, own code, already had a pass) are passed on, and a lost reply is safe to retry. |
| `/api/passes/claim-starter` with `saveDays: true` | `POST` | Signed Nostr proof | For subscribers (replaces the planned `mint-subscriber`): mints the `3` codes and stores `savedDays` in the grant and the signed pass, without starting any time. A later plain `claim-starter` starts every saved day and mints no second set of codes. An account with saved days cannot redeem an invite. |

---

## Part 4: Frontend Implementation Plan (Piyali)

### 1. Access Model & State Integration
- **`src/components/subscriptionAccessModel.js`** (and `subscriptionAccessModel.test.js`):
  - Extend `resolveSubscriptionAccess({ patreonVerified, passcodeVerified, passVerified })`:
    - `authorized = Boolean(patreonVerified || passVerified)`
    - `accessKind = patreonVerified ? "patreon" : passVerified ? "pass" : "none"`
    - `requiresPatreonMigration = Boolean(passcodeVerified) && !authorized`
- **`src/App.jsx`**:
  - Maintain `passStatusPayload` (hydrated from cached verified `signedPassEvent` immediately on boot, refreshed via `/api/passes/status` and/or Nostr relay query).
  - Compute `passVerified = Boolean(passStatusPayload?.freeAccessActive && passStatusPayload.freeAccessUntilMs > Date.now())` (clock-skew-adjusted via `serverNowMs` delta).
  - Pass `passVerified` into `resolveSubscriptionAccess(...)`. Because `needsSubscriptionPasscode` already reads `subscriptionAccess.authorized`, all `/subscribe` gating updates cleanly in one place.

### 2. New Frontend Utilities
- **`src/utils/pendingInviteCode.js`** (+ unit tests):
  - `captureInviteCodeFromLocation()`: on app load, reads `?invite=...`, normalizes and validates format (`^(PIY|RBE)-[A-Z0-9]{4}-[A-Z0-9]{4}$`), writes to `localStorage` (`piyali:pending_invite_code`), and removes `invite` from the URL via `history.replaceState`.
  - `readPendingInviteCode()`, `clearPendingInviteCode()`.
- **`src/utils/devicePassId.js`**:
  - Generates and persists a random client UUID in `localStorage` (`piyali:device_pass_id`) and hashes it with SHA-256 before sending to `/api/passes/*`.
- **`src/utils/nostrPassReader.js`** (+ unit tests):
  - Queries `["wss://relay.ditto.pub", "wss://relay.primal.net", "wss://nos.lol"]` with a 3s timeout for `{ kinds: [30078], authors: [PASS_ISSUER_HEX], "#d": [passIdentifier(userHex)] }`.
  - Verifies signature via `verifyEvent()` and validates `sub` hash matches `userHex`.
  - Caches the latest valid signed event in `localStorage` keyed by `npub` for instant cold-start checks.
- **`src/utils/invitePassesApi.js`**:
  - Wraps `/api/passes/preview`, `/api/passes/status`, `/api/passes/claim-starter`, `/api/passes/redeem`, `/api/passes/activate` using the same Nostr challenge/signing flow as `src/utils/patreonNostrProof.js`.

### 3. UI & User Journey Touchpoints

1. **Onboarding Hint Modal & Invite Link Arrival (`src/components/Onboarding.jsx`, `src/components/InviteOnboardingHintModal.jsx`, `src/App.jsx`)**:
   - On mount, run `captureInviteCodeFromLocation()`.
   - Show a lightweight, non-pushy **Onboarding Reward Hint Modal** (once per onboarding, dismissed cleanly with a single CTA) tailored to whichever path the user came from:
     - **Regular link (no `pendingInviteCode`):** Pre-empts the starter incentive upfront—*"Finish your first Daily Focus to unlock free full access (across Piyali & Robots Building Education) + 3 Guest Passes to share with friends and earn even more free time."*
     - **Invite link (`pendingInviteCode` present & validated via read-only `GET /api/passes/preview`):** Pre-empts the instant gift + pay-it-forward bonus—*"You've been gifted a free pass across Piyali & Robots Building Education! Finish setup to unlock it right away—then complete your first Daily Focus to reward your friend and unlock 3 Guest Passes of your own."*
   - Immediately after onboarding completes and `activeNpub` is persisted, if `pendingInviteCode` exists, silently run `POST /api/passes/redeem`:
     - On success (**Instant Gift**): clear `pendingInviteCode`, update `passStatusPayload`, show confirmation toast ("Your free pass is unlocked! Finish your first Daily Focus to reward your friend and unlock 3 Guest Passes.").
     - On already-used / expired / ineligible: clear `pendingInviteCode` and show a gentle non-blocking info toast (never block onboarding).

2. **First Daily Focus Task Completion (`src/App.jsx` & `src/components/InviteRewardModal.jsx`)**:
   - In the Daily Plate completion handler (`src/App.jsx`, right alongside `plateSnapshot` course completion around lines 13540–13677):
     - If `!passStatusPayload.starterClaimed && !passStatusPayload.inviteRedeemed && !patreonSubscriptionVerified` and the user just completed their first Daily Focus task:
       - Call `POST /api/passes/claim-starter`.
       - After the normal course celebration finishes (chained cleanly so modals never overlap), open a lightweight **Guest Pass Reward** drawer/modal showing:
         - *"7 free days unlocked!"*
         - *"You also unlocked 3 Guest Passes — give a friend a free month, and earn +1 free month yourself when they complete their first Daily Focus."*
         - Direct **Share invite** (`navigator.share` on mobile / clipboard fallback) + **Copy link** / **Copy code** controls.
     - If `passStatusPayload.inviteRedeemed && !passStatusPayload.referralActivated`:
       - When the invited user clears their first full Daily Focus plate (or hits the configured activation milestone), silently call `POST /api/passes/activate` to credit their inviter and unlock the friend's own 3 Guest Passes (showing a subtle "You unlocked 3 Guest Passes to share!" toast/card).

3. **Paywall Screen (`src/components/SubscriptionGate.jsx`)**:
   - Keep Patreon as the primary subscription card.
   - Add a clean secondary **"Have an invite code?"** collapsible/inline form (replacing the hidden legacy `SHOW_PASSCODE_UI` block, wired to `/api/passes/redeem` rather than the deprecated shared passcode).
   - If the user already has unused Guest Passes (e.g. they finished their 7-day starter window and hit `/subscribe`), surface a helpful secondary card: *"You have X Guest Passes left — invite a friend to unlock +1 free month."*

4. **Subscription Drawer / Settings (`src/components/SubscriptionSettingsPanel.jsx` & `src/components/subscriptionSettingsModel.js`)**:
   - When a pass is active (and Patreon is not linked), show a clear **Active Free Pass** status card:
     - Remaining days countdown (e.g. *"Free Pass active · 23 days remaining"*) + *"Works on both Piyali and Robots Building Education with your account key."*
     - Clear Patreon CTA alongside it so users can subscribe anytime without waiting for expiration.
   - Add a **Guest Passes** section listing the user's codes with status pills (`Available`, `Claimed — awaiting friend's first Daily Focus`, `Credited +1 month`), one-tap **Share / Copy link / Copy code**, and earned bonus progress (`1 of 3 free months earned`).

5. **Localization**:
   - Add localized copy module `src/components/invitePassesCopy.js` supporting all 10 app languages (`en`, `es`, `pt`, `it`, `fr`, `de`, `ja`, `hi`, `ar`, `zh`), following the pattern of `src/components/subscriptionPatreonFlowCopy.js`.

---

## Part 5: Cross-App Porting Guide for `embedded-sunset` (Robots Building Education)

Once Piyali's implementation is tested and deployed on `nosabo-30dcb`, bringing the exact same experience to `robotsbuildingeducation.com` (`embedded-sunset`) requires:

1. **Shared Issuer Secret:** Set the exact same `PASS_ISSUER_NSEC` in Secret Manager on `embedded-sunset` and configure the matching `PASS_ISSUER_NPUB` in RBE's env.
2. **Backend Function:** Deploy `functions/passes.js` + `functions/passesNostr.js` on `embedded-sunset` with `PASS_APP_ID=rbe` and `PASS_CODE_PREFIX=RBE`, plus the `/api/passes/**` rewrite in RBE's `firebase.json`.
3. **Access Resolver:** Include `nostrPassReader.js` + `/api/passes/status` in RBE's subscription access resolver so any `npub` with a valid `PASS_ISSUER_NPUB` signed `kind 30078` event unlocks RBE automatically (even before visiting RBE's `/api/passes/claim-starter`).
4. **RBE Onboarding Hint & First-Task Trigger:** Show the matching **Onboarding Reward Hint Modal** (regular vs. invited) during RBE onboarding, and hook RBE's first tutorial / learning task completion into `POST /api/passes/claim-starter` (for originating users) or `POST /api/passes/activate` (for invited users) so users who discover RBE first get the exact same starter pass + `RBE-` Guest Passes.
5. **Optional Cross-Prefix Manual Paste:** Set `PASSES_CROSS_APP_SECRET` on both projects + `PASS_PEER_REDEEM_URL` so manually pasting a `PIY-` code on RBE (or an `RBE-` code on Piyali) seamlessly redeems and publishes the Nostr pass.

---

## Part 6: Phased Rollout & Verification Plan

### Rollout Phases
- **Phase 1 — Backend & Nostr Pass Core (`nosabo-30dcb`):**
  - Implement `functions/passesNostr.js`, `functions/passes.js`, `functions/passes.test.js`, wire into `functions/index.js` and `firebase.json`.
  - Verify all transactions, anti-abuse guards, and Nostr signing/verification via automated tests and Firebase emulators.
- **Phase 2 — Piyali Frontend (Feature-Flagged):**
  - Implement `pendingInviteCode.js`, `devicePassId.js`, `nostrPassReader.js`, `invitePassesApi.js`, `subscriptionAccessModel.js` update, onboarding banner + auto-redeem, Daily Focus trigger + reward modal, `/subscribe` invite input, and Subscription Drawer Guest Passes section.
  - Ship behind a lightweight feature flag (`VITE_INVITE_PASSES_ENABLED`) for staging/emulator QA before enabling in production.
- **Phase 3 — Robots Building Education (`embedded-sunset`):**
  - Configure shared `PASS_ISSUER_NSEC` and port the backend + frontend pass reader/UI into RBE.
- **Phase 4 — Enhancements (Optional):**
  - ~~Mint Guest Passes for existing paying Patreon members~~ Built 2026-12-23 as the subscriber gift (`claim-starter` with `saveDays`).
  - Enforce `patreonAuthorized || passAuthorized` server-side on expensive AI/voice endpoints (e.g. `createGeminiLiveToken` / `talkTurn`) once `xp >= 300` if needed.

### Verification Checklist
- **Automated unit tests (`npm test` & `cd functions && npm test`):**
  - Single-use code atomically burns once; concurrent double-redeem rejects second caller.
  - Self-redemption (`issuer === redeemer`) rejected.
  - Alt-to-main stacking rejected once `starterClaimed` or `inviteRedeemed` is true.
  - Same-device self-referral still honors friend's pass (optional) or blocks inviter credit cleanly with audit reason `"same_device"`.
  - Lifetime cap (`MAX_REFERRAL_CREDITS = 3`) prevents 4th credit.
  - Signed `kind 30078` event passes `verifyEvent()`, rejects tampered content or wrong pubkey, and merges timestamps monotonically.
  - `pendingInviteCode` parses valid `PIY-`/`RBE-` codes, ignores malformed query strings, strips URL cleanly.
  - `resolveSubscriptionAccess` unlocks on `passVerified` without triggering legacy Patreon migration screen.
- **Manual / Emulator QA:**
  - Organic user enters onboarding → sees **Regular Hint Modal** priming the first Daily Focus reward → finishes 1st Daily Focus task → receives starter pass + 3 `PIY-` codes → crosses `300 XP` without hitting `/subscribe`.
  - Invited user opens `/?invite=PIY-...` in a fresh browser → sees **Invited Hint Modal** explaining instant gift + friend reward + 3 passes after 1st Daily Focus → does **not** burn code if tab closes before onboarding → auto-redeems cleanly upon finishing onboarding (instant gift unlocked).
  - Invited user finishes 1st Daily Focus activation milestone → inviter sees bonus days added and code badge flips to `Credited`, and invited user unlocks their own 3 `PIY-` Guest Passes.
  - Same `npub`/`nsec` imported into RBE reads the signed Nostr `kind 30078` event and unlocks RBE immediately without re-entering a code.
  - Relay failure test (blocking relays): cached local `signedPassEvent` + local `/api/passes/status` still unlocks without stalling app boot.

---

## Open Knobs to Confirm Before Coding

1. **Starter pass length:** `7 days` (recommended) or `14 days`?
2. **Invited friend pass length & inviter bonus length:** e.g. `14 days` or `30 days`?
3. **(Settled 2026-12-27: the full set.) Friend activation milestone to credit the inviter + unlock friend's 3 passes:** Complete **1st Daily Focus task** (fastest gratification, matches starter trigger) vs. **1st full Daily Focus plate** (stronger anti-self-farming signal)?
4. **Same-browser self-referral behavior on `/redeem`:** Block the friend's redemption outright if `deviceHash` matches the issuer, or allow redemption and only block the inviter's bonus credit? (Recommended: block only the inviter's credit—so two family members sharing one device can still try the app, while self-farming earns zero bonus.)
