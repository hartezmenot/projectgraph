# ProjectGraph quick start

1. **Checking an existing project?** Ask your coding agent to make an openable copy (`node make-openable.mjs --project .projectgraph/PROJECT.md --out projectgraph-open.html`), then double-click **`projectgraph-open.html`** in the project root — the project is already open, no import needed. Regenerate that copy whenever PROJECT.md changes; it is a snapshot, never the authority.
2. Otherwise open `projectgraph.html` by double-clicking it (or File → Open in your browser). It runs offline from your disk. Drag and drop your project folder, its `.projectgraph` folder, a `PROJECT.md`, or proposals onto the page and the editor finds the right file itself (multiple proposals queue one after another) — or choose **Open a project folder…**, **Import PROJECT.md**, **Review proposal**, **Create project**, or **Load sample** (illustrative planning data — no implementation verified). In Firefox, drag the folder onto the page: its folder chooser greys out *Upload* unless the folder row itself is selected.
3. Edit in the graph or the list (proposed nodes are greyed/dotted while awaiting approval; **Approve all proposed…** bulk-approves scope into the draft when an adopted graph is all proposed). Every change is a **draft** until you open **Review changes**, confirm your name and a reason, and **Apply** — or use **Apply & download PROJECT.md** to do both at once. To brief your agent on one node, select it, press **Ctrl+C**, and paste the brief into your agent chat with your instruction.
4. Click **Download PROJECT.md** and save it as `.projectgraph/PROJECT.md` in your project. If your browser saves it as `PROJECT (1).md`, rename it.
5. To continue later, regenerate/open `projectgraph-open.html`, drop the folder again, or re-import the file. Nothing is kept in the browser (except the name prefill in person fields).

## Adopting an existing repository

1. Give your coding agent the ProjectGraph skill (`skill/projectgraph/SKILL.md` in this bundle) and ask it to adopt the repository — `/projectgraph-adopt` if you installed the bundled commands, otherwise the plain words work too. For a new idea instead, `/projectgraph-brainstorm` blueprints it with you in the graph before any code; trivial fixes inside already-approved scope don't need either.
2. It writes `.projectgraph/proposals/PROJECT.proposed.md` and `CONTINUATION.proposed.md` without changing your code or running scripts.
3. In the editor choose **Review proposal…**, select that file, keep or untick items, then **Add selected to draft**, **Review changes**, **Apply**, and **Download PROJECT.md**.
4. Approve the continuation text and save it as `.projectgraph/CONTINUATION.md`.

## What "Verified" means

**Verified — human reviewed** appears only when a person recorded a review that cites current passing evidence for every acceptance criterion at the recorded `sourceRef`, the work is approved and marked ready for review, and all prerequisites are verified. ProjectGraph does not run tests or read source code.

## Recovery

Re-import the last `PROJECT.md` you kept (or restore it from Git). Earlier handoffs live in `.projectgraph/handoffs/`.
