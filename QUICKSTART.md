# ProjectGraph quick start

1. Open `projectgraph.html` by double-clicking it (or File → Open in your browser). It runs offline from your disk.
2. Choose **Create project**, **Import PROJECT.md**, **Review proposal**, or **Load sample** (illustrative planning data — no implementation verified).
3. Edit in the graph or the list. Every change is a **draft** until you open **Review changes**, enter your name and a reason, and **Apply**.
4. Click **Download PROJECT.md** and save it as `.projectgraph/PROJECT.md` in your project. If your browser saves it as `PROJECT (1).md`, rename it.
5. To continue later, open `projectgraph.html` again and import that file. Nothing is kept in the browser.

## Adopting an existing repository

1. Give your coding agent the ProjectGraph skill (`skill/projectgraph/SKILL.md` in this bundle) and ask it to adopt the repository.
2. It writes `.projectgraph/proposals/PROJECT.proposed.md` and `CONTINUATION.proposed.md` without changing your code or running scripts.
3. In the editor choose **Review proposal…**, select that file, keep or untick items, then **Add selected to draft**, **Review changes**, **Apply**, and **Download PROJECT.md**.
4. Approve the continuation text and save it as `.projectgraph/CONTINUATION.md`.

## What "Verified" means

**Verified — human reviewed** appears only when a person recorded a review that cites current passing evidence for every acceptance criterion at the recorded `sourceRef`, the work is approved and marked ready for review, and all prerequisites are verified. ProjectGraph does not run tests or read source code.

## Recovery

Re-import the last `PROJECT.md` you kept (or restore it from Git). Earlier handoffs live in `.projectgraph/handoffs/`.
