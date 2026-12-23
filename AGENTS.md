# Agent instructions

This repository contains the Android Expo app for internal student records at Universitas Buddhi Dharma. Implement the approved product and API contracts through the existing Expo project.

## Workflow

1. **Scope.** For implementation, read [Tasks](docs/TASKS.md), identify the relevant requirements in [PRD](docs/PRD.md), and map the change to the applicable cases in [Test Plan](docs/TEST-PLAN.md). For a multi-step task, state a short plan with a check for each step.
2. **Trace.** Inspect the current entry point, callers, stored data, and tests before editing. Use codebase-memory-mcp first if available. Index the repository if needed, then use `search_graph`, `trace_path`, and `get_code_snippet`. Use `query_graph` for broader relationships. Use `rg` for config, literals, or gaps in the graph.
3. **Align.** Read the owning documents below and apply the required Expo skills and Context7 workflow. When the user changes a requirement, update its owning specification and affected API or acceptance criteria before changing code. Resolve material scope, authorization, data, or release ambiguities with the user. State reversible assumptions and proceed with independent work.
4. **Implement.** Complete the affected flow across Android, API, and PostgreSQL where applicable. Reuse existing paths and conventions. Keep each change tied to the requested behavior, including its failure states and affected callers.
5. **Verify.** Run the repository lint and typecheck, plus the applicable acceptance checks below. Report the requirement or case IDs, actual results, and any checks that could not run. Record completion in [Tasks](docs/TASKS.md) only after the corresponding acceptance criteria pass.

## Read the owning document before editing

Use the [specification index](docs/spesifikasi-sistem.md) to navigate the package.

| Change | Required reading |
| --- | --- |
| Domain terms, user-facing labels, or roles | [Context](CONTEXT.md) and the affected [PRD](docs/PRD.md) requirements. |
| Screens, navigation, GIF, or UI states | [Design System](DESIGN.md) for visual rules and [UX Specification](docs/UX-SPEC.md) for behavior. For a report screen, also read the report flow in [System Design](docs/SYSTEM-DESIGN.md). |
| Runtime boundaries, dependencies, or component ownership | [Architecture](docs/ARCHITECTURE.md). For a decision that affects an existing ADR, read it through the [specification index](docs/spesifikasi-sistem.md). |
| API, authorization, or persistence | [System Design](docs/SYSTEM-DESIGN.md) and [OpenAPI](docs/openapi.yaml). Keep caller, validation, and response behavior in sync. |
| PDF generation or printing | [System Design](docs/SYSTEM-DESIGN.md) and [ADR 0001](docs/adr/0001-dataset-laporan-dan-pdf-android.md). |
| Environment, migrations, backups, or release | [Operations](docs/OPERATIONS.md) and the affected sections of [Architecture](docs/ARCHITECTURE.md) and [System Design](docs/SYSTEM-DESIGN.md). |

## Required Expo skills and Context7

**Expo skills.** At the start of implementation, load `expo2:expo-overview` or the specific Expo skill named by the user. Read its `SKILL.md` and load the matching task skill before editing. Route navigation to `expo2:expo-router`, screens and media to `expo2:expo-native-ui`, controls to `expo2:expo-ui`, network integration to `expo2:expo-data-fetching`, and SDK upgrades to `expo2:expo-upgrade`. Use the overview to select the applicable development-build or EAS skill. For backend changes, apply the Expo integration guidance to the Android-facing contract. If a required skill cannot be loaded, report it and continue tasks that do not depend on its guidance.

**Context7.** Use it for every implementation task before editing. Query the dependency that owns the changed behavior or its integration boundary, using the installed version. This applies to Android, backend, PostgreSQL, and tooling work. Resolve the library first unless the user supplied its Context7 ID, then fetch a focused topic with a versioned ID when available.

```sh
npx ctx7@latest library "<official library name>" "<specific topic and installed version>"
npx ctx7@latest docs "<Context7 ID>" "<focused API or configuration question>"
```

Use at most three Context7 commands per question. Keep credentials and student data out of queries. On a sandbox network failure, retry outside the default sandbox when available. On a quota failure, report it and mention `npx ctx7@latest login` or `CONTEXT7_API_KEY`. If Context7 remains unavailable, report the attempt and use the official documentation for the installed version where available.

**Expo version.** Read the installed Expo major from `package.json` and check the SDK-specific reference at `https://docs.expo.dev/versions/v<major>.0.0/` before using an Expo or React Native API. Use the [Expo documentation index](https://docs.expo.dev/llms.txt) for product docs outside the SDK reference. If Context7 retrieves another SDK's docs, verify the API against the installed SDK before coding.

**Expo tooling.** Follow the selected skill's Expo CLI guidance. Install mobile dependencies through `expo install` so Expo resolves SDK-compatible versions. When `bun.lock` is present, use `bunx` for Expo and EAS commands. Use a development build when a required native module is unavailable in Expo Go. Use EAS CLI for cloud builds, submission, and OTA updates when the task calls for them.

## Implementation boundaries

- **Android.** Use Expo Router for navigation. Place screens and layouts under `src/app/` and shared application logic outside it. In a Continuous Native Generation project, manage native settings through app config and config plugins.
- **Data.** Use PostgreSQL locally for development and the external PostgreSQL server for production, through the backend. Keep database credentials on the server. Use migration and seed procedures from Operations, and use fictional student data for tests and demos.
- **Contracts.** Keep validation and authorization on the backend. Preserve PostgreSQL constraints and transaction boundaries when editing flows such as invitation redemption or NIM uniqueness. Keep OpenAPI and the relevant acceptance cases synchronized with changes across the Android–API boundary.

## Acceptance checks

- **Baseline.** Run the configured lint script and `npx tsc --noEmit` (`bunx tsc --noEmit` for Bun). If `expo lint` would bootstrap missing config or dependencies during an unrelated task, use an isolated copy for that check or report the blocker with the existing baseline.
- **API and database.** Validate OpenAPI when it changes and run applicable integration cases against local PostgreSQL. When a change affects a documented transaction or uniqueness rule, run the concurrent case in Test Plan.
- **Android.** Exercise changed routes and loading, empty, error, and success states on Android as applicable. For banner changes, verify the bundled GIF and reduced-motion behavior. For report changes, compare preview and PDF and verify the relevant multi-page and print cases.
