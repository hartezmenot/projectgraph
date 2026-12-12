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
      "description": "Declared feature coverage; not a completion claim.\n\n```pg-preview\n{\"title\":\"Sample app \\u2014 Settings\",\"width\":960,\"height\":560,\"activeId\":\"tab-login\",\"elements\":[{\"id\":\"tab-login\",\"label\":\"Login\",\"kind\":\"tab\",\"x\":24,\"y\":64,\"w\":150,\"h\":36,\"nodeId\":\"login\"},{\"id\":\"tab-logout\",\"label\":\"Logout\",\"kind\":\"tab\",\"x\":186,\"y\":64,\"w\":150,\"h\":36,\"nodeId\":\"logout\"},{\"id\":\"tab-change\",\"label\":\"Change directory\",\"kind\":\"tab\",\"x\":348,\"y\":64,\"w\":210,\"h\":36,\"nodeId\":\"change-directory\"},{\"id\":\"tab-backup\",\"label\":\"Backup\",\"kind\":\"tab\",\"x\":570,\"y\":64,\"w\":150,\"h\":36,\"nodeId\":\"backup\"},{\"id\":\"panel-main\",\"label\":\"Tab content\",\"kind\":\"panel\",\"x\":24,\"y\":124,\"w\":560,\"h\":320,\"nodeId\":\"settings\"},{\"id\":\"input-dir\",\"label\":\"Directory path\",\"kind\":\"input\",\"x\":48,\"y\":180,\"w\":320,\"h\":40,\"nodeId\":\"change-directory\"},{\"id\":\"btn-save\",\"label\":\"Save changes\",\"kind\":\"button\",\"x\":48,\"y\":244,\"w\":180,\"h\":40,\"nodeId\":\"settings\"},{\"id\":\"btn-logout\",\"label\":\"Log out\",\"kind\":\"button\",\"x\":244,\"y\":244,\"w\":180,\"h\":40,\"nodeId\":\"logout\"},{\"id\":\"card-session\",\"label\":\"Session\",\"kind\":\"card\",\"x\":608,\"y\":124,\"w\":328,\"h\":320,\"nodeId\":\"login\"},{\"id\":\"txt-out\",\"label\":\"Signed out\",\"kind\":\"text\",\"x\":632,\"y\":184,\"w\":280,\"h\":24,\"nodeId\":\"logout\"}]}\n```",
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
