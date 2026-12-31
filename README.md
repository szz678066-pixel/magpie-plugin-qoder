# magpie-plugin-qoder

Fork of `@magpie-community/opencode-qoder-auth` v0.2.117, optimized for Magpie.

## Provider IDs (unchanged)

`qoder`, `qoder-cn`, `qoder-team`, `qwenwork`, `qwenwork-intl`, `qwenwork-enterprise`

- Daily check-in (`auth.checkin`) is exposed **only** on `qoder`, `qoder-cn` and `qoder-team` (unchanged from upstream).
- `qwenwork`, `qwenwork-intl`, `qwenwork-enterprise` keep `checkin: false` (their `daily_credits` wallet pool refreshes automatically and upstream has no claim endpoint); `auth.usage` still shows `daily_credits` from `/api/v1/adapter/user/wallets`.

## Optimizations

0. **Isolated Google Chrome sign-in (never default browser / Edge)**
   - `deviceSignIn` launches its own `chrome.exe` window via bundled `chrome-login.mjs` (`launchChromeWindow`, temp profile on `D:/MagpieData/chrome-login-tmp`) and returns `url: "", opened: true`, so the host never opens the system default browser.
   - The polling `callback()` keeps upstream `/api/v1/deviceToken/poll` logic and closes the Chrome window and cleans its temp profile in `finally` (on success, timeout or error).
   - Card button `open_browser` (`auth.action` + `usage().actions = [{ id: "open_browser", label: "打开独立谷歌浏览器" }]`) opens a per-account persistent Chrome profile (`openPersistentChrome`, stored under `D:/MagpieData/chrome-profiles/qoder/<sha256(uid)>`); it returns only `{ message }` (never `url`).

1. **Campaign request parity**
   - List URL adds `?clientType=10` (and `forceRefresh=true` on international `qoder`).
   - `campaignCall` sends `Cosy-Version` (probed from local Qoder `build-manifest.json` `productVersion`, fallback `0.4.3`), `Cosy-MachineOS` (e.g. `x86_64_win32`), and real `Cosy-MachineToken/Type/Code` only when read from the official `runtime-info` helper. **Never fabricates UMID headers.**
   - `campaignMachine` strips `NODE_OPTIONS`, `LD_PRELOAD` and `DYLD_INSERT_LIBRARIES` from child env; falls back to `["prod", "--account-stdin"]` if the default args fail.

2. **Claim all `CLAIMABLE` campaigns safely**
   - Loops over all `CLAIMABLE` campaigns with an interval of at least 1.2s (`QODER_CLAIM_GAP_MS` override for tests).
   - Handles `SAME_PERSON_ALREADY_CLAIMED` / already-claimed text as non-`failed` (`done`) and `BLOCKED` / `RISK_BLOCKED` as a non-30-min-retry answer (`ineligible`/`done` with `until` set to next 10:00 Beijing time, or `claimed` if another campaign succeeded earlier).
   - Always returns `message` truncated to ≤300 chars.

3. **One-time Refresh Token double-spend protection**
   - Keeps official `locks` (`vpc\0uid`), `client.auth.lock` and `client.auth.set` slot-exact writes.
   - Increases `SETTLE_MS` to `[400, 900, 1500]ms`.
   - Wraps `/api/v1/jobToken/refresh` in a cross-process directory lock at `D:/MagpieData/qoder/rt-locks/<sha256(refresh)>.lock` (60s stale cleanup, 30s timeout, `finally` release).
   - Persistent ledger `D:/MagpieData/qoder/rotated.json` records only `sha256(spent_old_rt) -> new_tokens` (never maps a new RT to itself). Inside the lock, a ledger hit reuses the already-rotated pair instead of spending the same one-time RT twice. The ledger is also consulted once on a 401/403 before declaring the sign-in expired.

4. **Chat UMID warm-up & stable per-account machine id**
   - On cache miss, `chatIdentityFor` warms UMID once with a bounded timeout (`QODER_UMID_WARM_MS`, ≤3s, default 2.5s); failure never blocks or breaks chat.
   - `machineId` at sign-in prefers the official persistent `machine_id` file (`~/.qoder/.auth/machine_id`, `~/.qoder-cn/.auth/machine_id`), otherwise a deterministic UUID derived from `sha256("qoder-mid:" + uid)` persisted in `D:/MagpieData/qoder/machine-ids.json`.

Data directory defaults to `D:/MagpieData/qoder` and can be overridden with `QODER_DATA_DIR`.
