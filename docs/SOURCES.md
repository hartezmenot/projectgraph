# Sources and design provenance

Reviewed 2026-11-12. These sources support narrow implementation observations; the product contract is a design decision and still requires tests.

- Prior conversation: “Project blueprint concept”, ID `6af59165-72d4-83ec-a26c-e16be85f2b39`, inspected with the conversation reader. The old downloadable blueprint was not available; see [reconciliation](RECONCILIATION.md).
- [React Flow — Save and Restore](https://reactflow.dev/examples/interaction/save-and-restore): demonstrates graph state persistence. ProjectGraph deliberately uses its own stable domain schema instead of adopting the library's runtime state as its file contract.
- [Vite — Building for Production](https://vite.dev/guide/build.html): documents relative asset bases. Relative bases alone do not establish that a portable offline single-file artifact works; that is an implementation and acceptance-test obligation here.
- [MDN source — Window.localStorage](https://github.com/mdn/content/blob/main/files/en-us/web/api/window/localstorage/index.md): notes undefined behavior for local-file URL storage. The design therefore does not depend on localStorage for durable project memory.

No provider authentication terms, model availability, SDK pricing or compatibility claims from the older conversation are asserted here. Revalidate primary package documentation when choosing implementation dependencies.
