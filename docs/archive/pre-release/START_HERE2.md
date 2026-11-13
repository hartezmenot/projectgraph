\# PROJECTGRAPH — EXISTING PROJECT ADOPTION \& CONTINUATION



\## Objective



ProjectGraph must support adopting existing software projects, including projects that were developed before ProjectGraph was installed.



Installing the ProjectGraph skill must never require the user to restart development, restructure their repository, or recreate their existing documentation.



\## 1. Adoption workflow



When the user runs `projectgraph adopt`, the system must:



1\. Identify the existing repository root.

2\. Detect the programming languages and frameworks.

3\. Inspect existing documentation, including `README.md`, `AGENTS.md`, `CLAUDE.md`, and project specifications where present.

4\. Inspect source files, configuration, scripts, and available test definitions.

5\. Identify entry points, modules, services, routes, settings, and dependencies.

6\. Identify existing features and relevant implementation files.

7\. Identify missing documentation, unknown features, possible gaps, and unverified functionality.

8\. Generate a proposed ProjectGraph blueprint.

9\. Generate `.projectgraph/CONTINUATION.md`.

10\. Present the generated baseline for human review before accepting it.



Repository inspection must be read-only by default. No existing source files, configuration, documentation, or agent instructions may be overwritten.



\## 2. Continuation document



Generate and maintain:



`.projectgraph/CONTINUATION.md`



This file must contain:



\### Project identity

\- Project name and purpose

\- Repository root

\- Frameworks and languages

\- Detected operating requirements



\### Existing implementation

\- Implemented features

\- Partially implemented features

\- Known bugs and blockers

\- Relevant source files

\- Feature dependencies



\### Architecture

\- Existing frontend structure

\- Existing backend structure

\- Data storage

\- Authentication and authorization

\- Integrations and configuration

\- Runtime and deployment assumptions



\### Verification

\- Available test commands

\- Tests successfully executed

\- Tests that failed

\- Tests that were not executed

\- Unverified implementation claims



\### Current development state

\- Most recently confirmed milestone

\- In-progress tasks

\- Approved upcoming tasks

\- Known risks

\- Existing technical debt



\### Project continuation rules

\- Preserve the established architecture unless an approved change requires otherwise.

\- Do not remove existing functionality without authorization.

\- Do not treat undocumented functionality as nonexistent.

\- Do not mark code as verified merely because its files exist.

\- Inspect relevant code and tests before modifying existing components.

\- Consult the latest approved blueprint and handoff before beginning a task.



\### Next recommended actions

Provide a prioritized list of proposed tasks, with feature IDs and dependencies.



\## 3. Visual graph initialization



Generate initial graph nodes from the adopted repository.



Each node must record:

\- Stable feature identifier

\- Feature name and description

\- Relevant source files

\- Parent node and dependencies

\- Implementation status

\- Verification status

\- Confidence and supporting evidence

\- Last reviewed timestamp



The application must let users correct the graph manually.



Unknown or inferred status must remain visually distinct from verified completion.



\## 4. Continued operation



After adoption, agents must read the ProjectGraph continuation context before beginning modifications.



ProjectGraph must support:



\- Reopening the adopted project

\- Editing or expanding existing feature nodes

\- Updating statuses manually

\- Recording architecture decisions

\- Generating new handoffs

\- Comparing the blueprint against the repository

\- Detecting possible stale documentation

\- Updating the continuation document without deleting historical decisions



\## 5. Skill integration



The canonical `SKILL.md` must recognize two workflows:



\*\*New project:\*\* Initialize ProjectGraph with a new blueprint.



\*\*Existing project:\*\* Adopt the repository, preserve established architecture, and generate a reviewed baseline before proceeding.



The skill must not assume that installing it means the project is new.



If an existing `.projectgraph/` directory is detected, the agent must load and continue that project rather than create a replacement.



\## 6. Data safety



\- Preserve pre-existing files and directories.

\- Do not overwrite `AGENTS.md`, `CLAUDE.md`, or other harness instructions.

\- Provide backup and recovery procedures.

\- Preserve manual graph edits when refreshing repository analysis.

\- Show conflicts between new scan results and existing approved information.

\- Do not execute arbitrary repository scripts during initial inspection without authorization.

\- Do not silently change a feature's requirements or verification state.



\## 7. Acceptance criteria



The adoption feature passes when:



\- An existing repository can be imported without changing its source code.

\- Initial Markdown documentation and graph data are generated.

\- Existing features are represented in the graph with appropriate uncertainty.

\- Users can manually correct the imported blueprint.

\- The approved blueprint persists after closing and reopening ProjectGraph.

\- A different compatible coding agent can read the continuation and handoff context.

\- Re-running adoption does not erase approved changes or create duplicate feature nodes.

\- Windows, macOS, and Linux are supported.



\## 8. Release priority



This functionality is \*\*mandatory for ProjectGraph v0.1\*\*.



Prioritize repository adoption, Markdown generation, manual correction, and persistence over animation, live monitoring, and advanced multi-agent orchestration.

