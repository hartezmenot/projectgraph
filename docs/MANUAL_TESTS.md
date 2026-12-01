# Manual tests that need a person or another machine

Automated results are in `docs/TEST_REPORT-*.md`. The procedures below cannot be performed by the implementation agent: they need a physical action, a human judgement, or hardware that was not available. Record results in the tables (Pass / Fail / Partial / Not run), with date, tester and the `projectgraph.html` SHA-256 you used. Leave rows "Not run" until they are really performed.

Use the RC1 file: `projectgraph.html` from `release/ProjectGraph-v0.1.0-rc.1.zip` (or build it: `npm ci && npm run check && npm run release`). Its SHA-256 is listed in `docs/RC1_VERIFICATION.md` and in the zip's `SHA256SUMS.txt`; check it with `certutil -hashfile projectgraph.html SHA256` (Windows) or `shasum -a 256 projectgraph.html` (macOS/Linux) and record it.

These checks must be done by a real person on real hardware. They must not be simulated, and in M2 the approval decision must be the reviewer's own.

## Gate status and where to record results

| Gate | Current status | Record in this file |
|---|---|---|
| M1 — physical offline, Windows + Edge | **Not run** | [M1 table](#m1--physical-network-disconnection-windows--edge) |
| M1-Linux — physical offline, Arch Linux + Firefox | **Not run** | [M1-Linux table](#m1-linux--physical-network-disconnection-arch-linux--firefox) |
| M2 — human adoption review | **Partial** — started 2026-12-01, not completed | [M2 table](#m2--human-review-of-an-agent-adoption-proposal-at19at21-human-step) |
| M3 — macOS + Safari | **Not run** | [M3 table](#m3--native-platform-smoke-at16) |

Record directly in the matching table. Use `Pass`, `Fail`, `Partial`, `Blocked`, or `Not run`. Never write `Pass` without the date, your name, the exact OS/browser version, the `projectgraph.html` SHA-256, the procedure you followed, and what you observed. Screenshots and command output supplement the record; they do not replace it.

Minimum evidence for a `Pass`:

- date (UTC or local with offset) and a real person's name or handle;
- the machine's OS and browser version;
- the HTML SHA-256 (RC1 is `12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4`);
- the network state for M1, and the Network/Console observation;
- the steps performed and the observed result;
- any deviation, failure, or confusing step;
- where the screenshots or command output are kept.

Record the result, then commit the table (or give the completed table to the agent). Only after a genuine result is recorded may `HANDOFF.md` or the release notes be updated. Do not mark a gate `Pass` from the automated native evidence; that evidence is separate and is recorded in [VERIFICATION-2026-11-30-linux.md](VERIFICATION-2026-11-30-linux.md).

Related records: [PUBLICATION_CHECKLIST.md](PUBLICATION_CHECKLIST.md) (what happens after the results), [RELEASE_NOTES-v0.1.0-rc.1.md](RELEASE_NOTES-v0.1.0-rc.1.md) (public-facing status), and [INSTALLING-THE-SKILL.md](INSTALLING-THE-SKILL.md) (agent setup for the M2 review).

## M1 — Physical network disconnection (Windows + Edge)

The automated suite uses Playwright's emulated offline mode plus the app's `connect-src 'none'` policy. This test removes the network for real.

1. Copy the RC1 `projectgraph.html` to a folder whose path contains a space and a non-ASCII character, e.g. `Desktop\PG test ü\`.
2. Turn off Wi-Fi and unplug Ethernet (or enable Airplane mode). Confirm a website no longer loads in Edge.
3. Double-click `projectgraph.html` (it opens via `file://`). Open DevTools → Network and Console before continuing.
4. Click **Create project**, name it, add a group and a feature, connect them (Inspector → Add relation), drag one node, **Review changes** → Apply with your name and a reason, **Download PROJECT.md**.
5. Close Edge completely, reopen the file (still offline), **Import/reload** the downloaded PROJECT.md. Both nodes, the relation and the moved position must be back.
6. Pass if: every step works, the Network tab lists only `file:`/`data:`/`blob:` entries, and the Console shows no errors.

| Date | Tester | OS / Edge version | HTML SHA-256 | Result | Notes |
|---|---|---|---|---|---|
| | | | | Not run | |

## M1-Linux — Physical network disconnection (Arch Linux + Firefox)

Prepared 2026-11-30 for the Arch Linux machine. Do this when no agent session depends on the network; the person performing it must record the result.

1. Extract `projectgraph.html` from `release/ProjectGraph-v0.1.0-rc.1.zip` (or copy `dist/projectgraph.html`) into a folder whose path contains a space and a non-ASCII character, e.g. `~/PG test ü/`.
2. Record its SHA-256 (`sha256sum projectgraph.html`). The RC1 HTML is `12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4`.
3. Disconnect Wi-Fi and unplug Ethernet (or enable airplane mode). Confirm Firefox cannot load a website.
4. Open the file with Firefox via `file://`. Open DevTools → Network and Console before continuing.
5. Click **Create project**, name it, add a group and a feature, connect them (Inspector → Add relation), drag one node, **Review changes** → Apply with your name and a reason, **Download PROJECT.md**.
6. Close Firefox completely, reopen the file (still offline), **Import/reload** the downloaded PROJECT.md. Both nodes, the relation and the moved position must be back.
7. Pass if every step works, the Network tab lists only `file:`/`data:`/`blob:` entries, and the Console shows no page errors.

| Date | Tester | OS / Firefox version | HTML SHA-256 | Result | Notes |
|---|---|---|---|---|---|
| | | | | Not run | |

## M2 — Human review of an agent adoption proposal (AT19/AT21 human step)

In the 2026-11-12 run the reviewer was a script. This step needs a real person.

Material: `docs/evidence/AT19-2026-11-12/initial-adoption/PROJECT.proposed.md` and `CONTINUATION.proposed.md` (written by the agent from the fixture in `tests/fixtures/adoption-repo/`; read its `README.md`, `src/cli.js`, `src/store.js` to judge the claims).

1. Open `projectgraph.html`, choose **Review proposal…**, select the PROJECT.proposed.md above.
2. For each item decide whether the claim is supported by the fixture source. Check in particular: `notes-export` is marked missing/absent; `notes-search` is undocumented but present; no node shows Verified; the flagged sourceRef item.
3. Add the items you accept, approve the scope you would approve, Review & Apply with your name, Download PROJECT.md.
4. Read CONTINUATION.proposed.md: is every statement labelled, is anything overstated?
5. Record: items accepted / rejected and why, any claim you found wrong or overstated, any UI step that was confusing.

| Date | Reviewer | Items accepted / total | Wrong or overstated claims | UI problems | Result |
|---|---|---|---|---|---|
| 2026-12-01 | Owner (role only) | Some items applied; counts not recorded | Not assessed — review incomplete | Owner reported the app is hard to use; details not recorded | **Partial** — opened, read some, applied some; not completed |

Owner note (2026-12-01): the M2 review was started but not completed. The owner applied some items, then accepted the release candidate for now without a final M2 approval. This row must not be read as a completed human adoption review.

Automated native evidence (2026-11-30): the installed Firefox 161 proposal-review path was exercised through geckodriver — 20 selectable items, one deselected, 9 adopted nodes, all leaves proposed, no evidence/reviews, revision 1. This proves the UI path, not a human judgement; the M2 row stays Partial until a person completes the review. Evidence: `docs/evidence/LINUX-2026-11-30/`.

## M3 — Native platform smoke (AT16)

Repeat M1 steps 3–5 (network may stay on) on each platform with the same HTML file. Playwright WebKit is not Safari and does not count.

| OS and version | Browser and version | Offline launch | Create/edit/apply/export | Fresh reimport | Result |
|---|---|---|---|---|---|
| macOS | Safari | Not run | Not run | Not run | Not run |
| Linux (distribution) | Firefox | Not run | Not run | Not run | Not run |

Automated native evidence (2026-11-30): Arch Linux + installed Firefox 161, driven through geckodriver from a `file://` path with spaces and non-ASCII characters. The release-zip HTML passed create/drag/apply/download/fresh-session reimport and proposal/handoff/continuation/decision downloads, with no runtime network resource entries. This is native-browser evidence but not a human manual smoke test, so the Linux row above remains Not run. See `docs/VERIFICATION-2026-11-30-linux.md`.
