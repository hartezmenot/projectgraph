# Sample workspace

This is illustrative planning data for learning ProjectGraph, not the ProjectGraph application's implementation tracker. Referenced source files do not exist in this sample. No tests, source changes, or human verification are claimed. The date is sample metadata.

## Goal

Keep a small application's declared Settings features visible. Login and Logout are accepted sample scope; Change directory is a proposal; Backup settings is deferred. Their presence makes incomplete coverage visible.

<!-- projectgraph:data:start -->
```json
{
  "schemaVersion": 1,
  "id": "sample-workspace",
  "title": "Sample workspace — planning only",
  "revision": 0,
  "sourceRef": "unversioned",
  "updatedAt": "2026-11-12T00:00:00Z",
  "viewport": {
    "x": 0,
    "y": 0,
    "zoom": 1
  },
  "nodes": [
    {
      "id": "settings",
      "kind": "group",
      "title": "Settings",
      "description": "Declared feature coverage; not a completion claim.",
      "scope": "approved",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [],
      "sourcePaths": [],
      "position": {
        "x": 40,
        "y": 40
      }
    },
    {
      "id": "login",
      "kind": "feature",
      "title": "Login",
      "description": "Allow the user to enter the sample application.",
      "scope": "approved",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "valid-login",
          "text": "Valid sample credentials open the home screen."
        },
        {
          "id": "invalid-login",
          "text": "Invalid credentials show an accessible error."
        }
      ],
      "sourcePaths": [
        "src/auth/login.ts"
      ],
      "position": {
        "x": 40,
        "y": 220
      }
    },
    {
      "id": "logout",
      "kind": "feature",
      "title": "Logout",
      "description": "Expose a working exit from the signed-in session.",
      "scope": "approved",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "session-cleared",
          "text": "Logging out clears the local session and returns to login."
        }
      ],
      "sourcePaths": [
        "src/auth/logout.ts"
      ],
      "position": {
        "x": 360,
        "y": 220
      }
    },
    {
      "id": "change-directory",
      "kind": "feature",
      "title": "Change directory",
      "description": "Idea awaiting a human scope decision.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "select-folder",
          "text": "The user can select a new project directory and see the updated location."
        }
      ],
      "sourcePaths": [],
      "position": {
        "x": 680,
        "y": 220
      }
    },
    {
      "id": "backup",
      "kind": "task",
      "title": "Backup settings",
      "description": "Deferred idea; excluded from approved coverage.",
      "scope": "deferred",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "restore-settings",
          "text": "A retained backup can restore the intended settings."
        }
      ],
      "sourcePaths": [],
      "position": {
        "x": 360,
        "y": 400
      }
    }
  ],
  "edges": [
    {
      "id": "settings-login",
      "type": "contains",
      "source": "settings",
      "target": "login"
    },
    {
      "id": "settings-logout",
      "type": "contains",
      "source": "settings",
      "target": "logout"
    },
    {
      "id": "settings-directory",
      "type": "contains",
      "source": "settings",
      "target": "change-directory"
    },
    {
      "id": "settings-backup",
      "type": "contains",
      "source": "settings",
      "target": "backup"
    },
    {
      "id": "logout-needs-login",
      "type": "depends_on",
      "source": "logout",
      "target": "login"
    }
  ],
  "evidence": [],
  "reviews": [],
  "history": []
}
```
<!-- projectgraph:data:end -->

## Working notes

Maintain [HANDOFF.md](HANDOFF.md) and [DECISIONS.md](DECISIONS.md) beside this file. Use a real retained source reference and actual evidence before reviewing any implementation. The graph editor does not create the sample application's files.
