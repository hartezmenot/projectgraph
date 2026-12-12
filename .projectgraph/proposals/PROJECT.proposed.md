# Brainstorm proposal — live monitoring & phone companion ("add feature")

> Proposed blueprint written by the agent from the owner's request prompt. Nothing here is approved yet: review in the editor, pick an option by approving its group, and only then does implementation start.

## Your request (as understood)

ProjectGraph is for the agent *and* the human watching together. While the agent works, you want to see side-by-side where it is right now — which node it implements/fixes, which files it touches — instead of discovering drift afterwards. Approval/disapproval is for brainstorming scope up front; after that, ProjectGraph's job is visibility and anti-drift, not per-step permission. Two expansions were asked for:

1. **Phone companion:** open ProjectGraph on the phone, see each session/project, where the agent currently is, and a clear *disconnected — please connect* state when the PC session is gone.
2. **Live tree ⇄ graph:** a CLI-like text tree (Settings → Login/Logout/Add profile…) beside the rectangle graph — bullets grey (planned) → blue (in progress) → orange (bug/blocked) → green (pass), with a whole-project smoke state that is green only when the entire smoke run passes. Clicking a part (tree bullet, graph rectangle, or screen-preview element) picks that node, and typing there delivers a steer to the agent — graph changes first, implementation only after acceptance.

## Pick an option (approve the group that fits)

- **Option A — File-bridge live monitoring (recommended first).** No server. Sessions write presence/activity files; a folder-opened editor polls them live; the dashboard tree syncs with the graph; phone viewing is milestone snapshots with honest age labels. Tradeoff: a steer queues instantly but is acted on at the agent's next check — nothing can wake an idle agent turn.
- **Option B — Optional LAN companion server (phase 2, only if real-time phone is must-have).** Read-only local server + token pairing + responsive phone dashboard + disconnect banner. Tradeoff: new security surface and a process to run; blocked until its own security ADR. The editor file itself stays server-free either way.
- **Defer both** is also a valid pick: leave the DECIDE task proposed and continue with today's snapshot/polling activity.

Pick by approving one option group's nodes in the editor (per-group approve opens Review & Apply). Approving is scope approval only — green still requires evidence + your review later.

## Limitations today (baseline this proposal would change)

- Live activity exists as snapshot + folder-picker polling; there is no session presence, sessions list, dashboard tree mode, or smoke rollup yet.
- No mobile layout, no LAN/phone live view, and no push channel to an idle agent (by design — see the risks group).
- Ask-the-agent steers are request files; delivery is at the agent's next check, not instant.

<!-- projectgraph:data:start -->
```json
{
  "schemaVersion": 1,
  "id": "projectgraph",
  "title": "ProjectGraph",
  "revision": 0,
  "sourceRef": "591bf0b8913ddd7bff1d1d21314deb697aabb684",
  "updatedAt": "2026-12-12T11:36:59Z",
  "viewport": {
    "x": 0,
    "y": 0,
    "zoom": 0.8
  },
  "nodes": [
    {
      "id": "foundation",
      "kind": "group",
      "title": "Current foundation",
      "description": "Already shipped baseline this brainstorm builds on (documented from source/README).",
      "scope": "approved",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [],
      "sourcePaths": [],
      "position": {
        "x": 40,
        "y": 40
      },
      "discovery": "planned",
      "confidence": "high"
    },
    {
      "id": "option-a",
      "kind": "group",
      "title": "Option A — File-bridge live monitoring (recommended first)",
      "description": "No server. Agent sessions write presence/activity files; the editor polls them when a folder is open and shows a live dashboard. Phone gets milestone snapshots. Tradeoff: no true push to an idle agent — requests queue as files and act on the next check. Lowest risk, keeps the one-file offline rule.\n\n```pg-preview\n{\"title\":\"Live dashboard (Option A)\",\"width\":960,\"height\":600,\"activeId\":\"tab-dash\",\"elements\":[{\"id\":\"tab-dash\",\"label\":\"Dashboard\",\"kind\":\"tab\",\"x\":24,\"y\":64,\"w\":170,\"h\":36,\"nodeId\":\"dashboard-tree\"},{\"id\":\"tab-sessions\",\"label\":\"Sessions\",\"kind\":\"tab\",\"x\":206,\"y\":64,\"w\":170,\"h\":36,\"nodeId\":\"session-presence\"},{\"id\":\"tab-smoke\",\"label\":\"Smoke\",\"kind\":\"tab\",\"x\":388,\"y\":64,\"w\":150,\"h\":36,\"nodeId\":\"smoke-rollup\"},{\"id\":\"tab-steer\",\"label\":\"Steer queue\",\"kind\":\"tab\",\"x\":550,\"y\":64,\"w\":180,\"h\":36,\"nodeId\":\"steer-queue\"},{\"id\":\"panel-tree\",\"label\":\"Live tree \\u2014 Settings\",\"kind\":\"panel\",\"x\":24,\"y\":124,\"w\":380,\"h\":360,\"nodeId\":\"dashboard-tree\"},{\"id\":\"panel-graph\",\"label\":\"Graph + activity\",\"kind\":\"panel\",\"x\":428,\"y\":124,\"w\":504,\"h\":360,\"nodeId\":\"sessions-list\"},{\"id\":\"btn-approve\",\"label\":\"Approve this option\",\"kind\":\"button\",\"x\":24,\"y\":508,\"w\":260,\"h\":44,\"nodeId\":\"decide-monitoring\"}]}\n```",
      "scope": "approved",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [],
      "sourcePaths": [],
      "position": {
        "x": 340,
        "y": 40
      },
      "discovery": "planned",
      "confidence": "high"
    },
    {
      "id": "option-b",
      "kind": "group",
      "title": "Option B — Optional LAN companion server (phase 2, only if needed)",
      "description": "A small opt-in local server serves a read-only live view to a phone on the same network, with token pairing and a steer queue. Tradeoff: new security surface (auth, exposure, firewall), a runtime process to run/stop, and an explicit exception to the no-server default — needs its own security ADR before any code.\n\n```pg-preview\n{\"title\":\"Phone live view (Option B)\",\"width\":420,\"height\":760,\"elements\":[{\"id\":\"panel-sessions\",\"label\":\"Sessions\",\"kind\":\"panel\",\"x\":24,\"y\":70,\"w\":372,\"h\":180,\"nodeId\":\"phone-live-view\"},{\"id\":\"panel-current\",\"label\":\"Current node\",\"kind\":\"panel\",\"x\":24,\"y\":270,\"w\":372,\"h\":160,\"nodeId\":\"session-presence\"},{\"id\":\"txt-disc\",\"label\":\"Disconnected \\u2014 please connect\",\"kind\":\"text\",\"x\":24,\"y\":460,\"w\":372,\"h\":28,\"nodeId\":\"phone-live-view\"},{\"id\":\"btn-steer\",\"label\":\"Send a steer\",\"kind\":\"button\",\"x\":24,\"y\":510,\"w\":372,\"h\":48,\"nodeId\":\"steer-api\"},{\"id\":\"panel-smoke\",\"label\":\"Smoke\",\"kind\":\"panel\",\"x\":24,\"y\":580,\"w\":372,\"h\":120,\"nodeId\":\"phone-live-view\"}]}\n```",
      "scope": "approved",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [],
      "sourcePaths": [],
      "position": {
        "x": 640,
        "y": 40
      },
      "discovery": "planned",
      "confidence": "high"
    },
    {
      "id": "risks",
      "kind": "group",
      "title": "Open questions & risks",
      "description": "Decisions and failure modes the chosen option must answer honestly.",
      "scope": "approved",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [],
      "sourcePaths": [],
      "position": {
        "x": 940,
        "y": 40
      },
      "discovery": "planned",
      "confidence": "high"
    },
    {
      "id": "offline-editor",
      "kind": "feature",
      "title": "Offline single-file editor",
      "description": "One self-contained projectgraph.html over file:// on Windows/macOS/Linux; import/draft/review-apply/download loop.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "c1",
          "text": "Opens offline from file:// with no server, account, or runtime download"
        },
        {
          "id": "c2",
          "text": "PROJECT.md round-trips byte-identically through import/export"
        }
      ],
      "sourcePaths": [
        "src/ui/App.tsx",
        "README.md"
      ],
      "position": {
        "x": 40,
        "y": 220
      },
      "implementation": "present",
      "discovery": "documented",
      "confidence": "high"
    },
    {
      "id": "proposal-tray",
      "kind": "feature",
      "title": "Proposal queue + waiting tray",
      "description": "Agents write proposals; editor queues Proposal 1..N with Add-to-draft / Reject / Later semantics and a persistent waiting alarm.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "c1",
          "text": "Multiple proposals review sequentially without losing earlier accepts"
        }
      ],
      "sourcePaths": [
        "src/ui/Dialogs.tsx",
        "src/platform/dropFiles.ts"
      ],
      "position": {
        "x": 40,
        "y": 370
      },
      "implementation": "present",
      "discovery": "documented",
      "confidence": "high"
    },
    {
      "id": "ask-agent-bridge",
      "kind": "feature",
      "title": "Ask-the-agent request files",
      "description": "Clicking a node and typing in the Ask box writes proposals/agent-requests/*.md; the agent answers graph-first on its next check.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "c1",
          "text": "A clicked node plus typed instruction becomes a durable request file with no copy-paste"
        }
      ],
      "sourcePaths": [
        "src/platform/clipboardText.ts",
        "src/ui/Inspector.tsx"
      ],
      "position": {
        "x": 40,
        "y": 520
      },
      "implementation": "present",
      "discovery": "documented",
      "confidence": "high"
    },
    {
      "id": "activity-snapshot",
      "kind": "feature",
      "title": "Agent activity snapshot + folder polling",
      "description": "agent-activity.md (node/step/touched/drift) shows as a snapshot in openers and polls live when the folder was opened via directory picker.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "c1",
          "text": "Current node, step, and touched files are visible beside the graph"
        }
      ],
      "sourcePaths": [
        "src/platform/agentActivity.ts",
        "scripts/check-project.mjs"
      ],
      "position": {
        "x": 40,
        "y": 670
      },
      "implementation": "partial",
      "discovery": "observed",
      "confidence": "high"
    },
    {
      "id": "session-presence",
      "kind": "task",
      "title": "Per-session presence files",
      "description": "Each agent session writes its own proposals/sessions/<id>.md: session id, project, host, branch, status, heartbeat updated-at. Editor shows fresh vs stale; stale reads as \"PC session disconnected — please connect\", worded as last-seen, never as proven death.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "c1",
          "text": "Multiple simultaneous sessions are distinguishable in the editor"
        },
        {
          "id": "c2",
          "text": "Stale heartbeat is labeled last-seen/disconnected-please-connect, not crashed"
        }
      ],
      "sourcePaths": [],
      "position": {
        "x": 340,
        "y": 220
      },
      "implementation": "absent",
      "discovery": "planned",
      "confidence": "high"
    },
    {
      "id": "sessions-list",
      "kind": "task",
      "title": "Sessions list in the editor",
      "description": "Dashboard lists every session (project · host · current node · status); clicking a session focuses its node in the graph and filters the activity panel.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "c1",
          "text": "Clicking a session selects its current node in the graph"
        }
      ],
      "sourcePaths": [],
      "position": {
        "x": 340,
        "y": 370
      },
      "implementation": "absent",
      "discovery": "planned",
      "confidence": "high"
    },
    {
      "id": "dashboard-tree",
      "kind": "task",
      "title": "Dashboard tree mode (live bullets)",
      "description": "A text-tree beside the graph: groups expand to features/tasks as bullets. Grey = planned/proposed, blue = in progress, orange = bug/blocked/failed, green = verified. Clicking a bullet opens that part in the graph; graph selection highlights the bullet. The CLI-like list and the rectangle graph stay in sync side-by-side.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "c1",
          "text": "Bullet colors follow the same derived statuses as the graph (no second source of truth)"
        },
        {
          "id": "c2",
          "text": "Clicking a bullet focuses its graph node and vice versa"
        }
      ],
      "sourcePaths": [],
      "position": {
        "x": 340,
        "y": 520
      },
      "implementation": "absent",
      "discovery": "planned",
      "confidence": "high"
    },
    {
      "id": "smoke-rollup",
      "kind": "task",
      "title": "Whole-project smoke rollup",
      "description": "A project-level smoke state shown in the dashboard: green ONLY when the whole-project smoke run passes (recorded smoke evidence), otherwise grey/blue/orange by actual state. A single green node can never paint the project green.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "c1",
          "text": "Project smoke pill is green only with a current passing whole-project smoke record"
        }
      ],
      "sourcePaths": [],
      "position": {
        "x": 340,
        "y": 670
      },
      "implementation": "absent",
      "discovery": "planned",
      "confidence": "high"
    },
    {
      "id": "steer-queue",
      "kind": "task",
      "title": "Instant steer queue (file bridge)",
      "description": "Ask-box sends land in the tray instantly with a queued indicator; the agent contract is to drain agent-requests on every check/continue and at each implementation step boundary. Honest limit: nothing can wake an idle agent turn — right away means queued visibly now, acted on at the agent’s next tool call/check.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "c1",
          "text": "Sent steers are visibly queued in the editor immediately"
        },
        {
          "id": "c2",
          "text": "Agent drains requests as graph-first proposals without implementing ahead of acceptance"
        }
      ],
      "sourcePaths": [],
      "position": {
        "x": 340,
        "y": 820
      },
      "implementation": "absent",
      "discovery": "planned",
      "confidence": "high"
    },
    {
      "id": "phone-snapshot",
      "kind": "task",
      "title": "Phone snapshot viewing",
      "description": "Milestone openable copies (with activity snapshot + generation stamp) are the phone view: transfer by chat/cloud/USB, open on the phone, see last-known state with its age. No live claim is made from a snapshot.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "c1",
          "text": "Phone snapshot shows generated-at and last-known activity age"
        }
      ],
      "sourcePaths": [],
      "position": {
        "x": 340,
        "y": 970
      },
      "implementation": "absent",
      "discovery": "planned",
      "confidence": "high"
    },
    {
      "id": "lan-companion-server",
      "kind": "task",
      "title": "Optional LAN companion server",
      "description": "Opt-in dev tool (Node, repo-side only — never required by the editor file) serving a read-only live dashboard on the local network. Blocked until a security ADR settles token pairing, read-only scope, binding, and shutdown. Tradeoff: real phone/live push vs new exposure and a process to babysit.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "c1",
          "text": "No server code lands before its security ADR is accepted"
        },
        {
          "id": "c2",
          "text": "Server is read-only and off by default"
        }
      ],
      "sourcePaths": [],
      "position": {
        "x": 640,
        "y": 220
      },
      "implementation": "absent",
      "discovery": "planned",
      "confidence": "high"
    },
    {
      "id": "phone-live-view",
      "kind": "task",
      "title": "Phone live view + disconnect state",
      "description": "Responsive phone dashboard fed by the companion: sessions list, live tree, current node per session. When the PC heartbeat goes stale it shows \"Disconnected — please connect\" with last-seen time.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "c1",
          "text": "Phone view fits a small screen without the full canvas editor"
        },
        {
          "id": "c2",
          "text": "Stale PC session is visibly disconnected, not silently frozen"
        }
      ],
      "sourcePaths": [],
      "position": {
        "x": 640,
        "y": 370
      },
      "implementation": "absent",
      "discovery": "planned",
      "confidence": "high"
    },
    {
      "id": "steer-api",
      "kind": "task",
      "title": "Steer queue API for companion",
      "description": "Phone/editor steers enter the same agent-request queue through the companion; the agent drains via its check contract. Push-to-agent is explicitly NOT promised: the agent acts at its next tool call/check.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "c1",
          "text": "Steers from phone and desktop land in one ordered queue"
        }
      ],
      "sourcePaths": [],
      "position": {
        "x": 640,
        "y": 520
      },
      "implementation": "absent",
      "discovery": "planned",
      "confidence": "high"
    },
    {
      "id": "heartbeat-staleness",
      "kind": "task",
      "title": "Risk: heartbeat false-stale",
      "description": "Agents are idle between tool calls (long builds, thinking). Define freshness windows per status (implementing vs waiting) so \"disconnected\" is a last-seen statement with a threshold, never a false death claim.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "c1",
          "text": "Stale wording and thresholds are decided before presence ships"
        }
      ],
      "sourcePaths": [],
      "position": {
        "x": 940,
        "y": 220
      },
      "implementation": "absent",
      "discovery": "planned",
      "confidence": "high"
    },
    {
      "id": "session-identity",
      "kind": "task",
      "title": "Risk: multi-session identity & cleanup",
      "description": "Session ids differ per harness (OpenCode/Claude/manual). Decide naming, who creates/closes files, and cleanup of abandoned session files without deleting evidence.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "c1",
          "text": "Abandoned session files do not accumulate as fake-live entries"
        }
      ],
      "sourcePaths": [],
      "position": {
        "x": 940,
        "y": 370
      },
      "implementation": "absent",
      "discovery": "planned",
      "confidence": "high"
    },
    {
      "id": "phone-privacy",
      "kind": "task",
      "title": "Risk: phone/LAN privacy & security",
      "description": "Project graphs and activity can contain sensitive filenames and plans. Any LAN mode needs pairing/auth, read-only guarantees, and a plain-language warning; snapshots shared to phones are the user’s explicit transfer.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "c1",
          "text": "Security decision recorded before any server code"
        }
      ],
      "sourcePaths": [],
      "position": {
        "x": 940,
        "y": 520
      },
      "implementation": "absent",
      "discovery": "planned",
      "confidence": "high"
    },
    {
      "id": "agent-push-limit",
      "kind": "task",
      "title": "Risk: cannot wake an idle agent",
      "description": "No file or queue can interrupt an agent mid-turn or while idle. UX must say \"queued — agent will pick this up at its next check\" instead of implying instant delivery.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "c1",
          "text": "Steer UI wording never promises instant agent receipt"
        }
      ],
      "sourcePaths": [],
      "position": {
        "x": 940,
        "y": 670
      },
      "implementation": "absent",
      "discovery": "planned",
      "confidence": "high"
    },
    {
      "id": "decide-monitoring",
      "kind": "task",
      "title": "DECIDE: pick monitoring architecture",
      "description": "Choose Option A (recommended first), Option B (phase 2), or defer. Record the choice and rejected alternatives in DECISIONS.md (new ADR) at approval time.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "c1",
          "text": "Exactly one option is approved in the editor"
        },
        {
          "id": "c2",
          "text": "Rejected option is explicitly deferred, with the reason recorded"
        }
      ],
      "sourcePaths": [],
      "position": {
        "x": 40,
        "y": 820
      },
      "implementation": "absent",
      "discovery": "planned",
      "confidence": "high"
    }
  ],
  "edges": [
    {
      "id": "foundation-has-offline-editor",
      "type": "contains",
      "source": "foundation",
      "target": "offline-editor"
    },
    {
      "id": "foundation-has-proposal-tray",
      "type": "contains",
      "source": "foundation",
      "target": "proposal-tray"
    },
    {
      "id": "foundation-has-ask-agent-bridge",
      "type": "contains",
      "source": "foundation",
      "target": "ask-agent-bridge"
    },
    {
      "id": "foundation-has-activity-snapshot",
      "type": "contains",
      "source": "foundation",
      "target": "activity-snapshot"
    },
    {
      "id": "foundation-has-decide-monitoring",
      "type": "contains",
      "source": "foundation",
      "target": "decide-monitoring"
    },
    {
      "id": "option-a-has-session-presence",
      "type": "contains",
      "source": "option-a",
      "target": "session-presence"
    },
    {
      "id": "option-a-has-sessions-list",
      "type": "contains",
      "source": "option-a",
      "target": "sessions-list"
    },
    {
      "id": "option-a-has-dashboard-tree",
      "type": "contains",
      "source": "option-a",
      "target": "dashboard-tree"
    },
    {
      "id": "option-a-has-smoke-rollup",
      "type": "contains",
      "source": "option-a",
      "target": "smoke-rollup"
    },
    {
      "id": "option-a-has-steer-queue",
      "type": "contains",
      "source": "option-a",
      "target": "steer-queue"
    },
    {
      "id": "option-a-has-phone-snapshot",
      "type": "contains",
      "source": "option-a",
      "target": "phone-snapshot"
    },
    {
      "id": "option-b-has-lan-companion-server",
      "type": "contains",
      "source": "option-b",
      "target": "lan-companion-server"
    },
    {
      "id": "option-b-has-phone-live-view",
      "type": "contains",
      "source": "option-b",
      "target": "phone-live-view"
    },
    {
      "id": "option-b-has-steer-api",
      "type": "contains",
      "source": "option-b",
      "target": "steer-api"
    },
    {
      "id": "risks-has-heartbeat-staleness",
      "type": "contains",
      "source": "risks",
      "target": "heartbeat-staleness"
    },
    {
      "id": "risks-has-session-identity",
      "type": "contains",
      "source": "risks",
      "target": "session-identity"
    },
    {
      "id": "risks-has-phone-privacy",
      "type": "contains",
      "source": "risks",
      "target": "phone-privacy"
    },
    {
      "id": "risks-has-agent-push-limit",
      "type": "contains",
      "source": "risks",
      "target": "agent-push-limit"
    },
    {
      "id": "sessions-list-needs-session-presence",
      "type": "depends_on",
      "source": "sessions-list",
      "target": "session-presence"
    },
    {
      "id": "dashboard-tree-needs-session-presence",
      "type": "depends_on",
      "source": "dashboard-tree",
      "target": "session-presence"
    },
    {
      "id": "phone-live-view-needs-lan-companion-server",
      "type": "depends_on",
      "source": "phone-live-view",
      "target": "lan-companion-server"
    },
    {
      "id": "steer-api-needs-lan-companion-server",
      "type": "depends_on",
      "source": "steer-api",
      "target": "lan-companion-server"
    },
    {
      "id": "decide-monitoring-needs-heartbeat-staleness",
      "type": "depends_on",
      "source": "decide-monitoring",
      "target": "heartbeat-staleness"
    },
    {
      "id": "decide-monitoring-needs-phone-privacy",
      "type": "depends_on",
      "source": "decide-monitoring",
      "target": "phone-privacy"
    },
    {
      "id": "decide-monitoring-needs-agent-push-limit",
      "type": "depends_on",
      "source": "decide-monitoring",
      "target": "agent-push-limit"
    }
  ],
  "evidence": [],
  "reviews": [],
  "history": []
}
```
<!-- projectgraph:data:end -->


## How this proposal was made

Brainstormed via `/projectgraph-brainstorm` from the owner's prompt (2026-12-12). Current-foundation nodes are documented from README/source; option nodes are proposals, not commitments. Run `scripts/check-project.mjs` on this file and open the generated `projectgraph-open.html` to review it in the editor.
