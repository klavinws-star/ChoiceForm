# Architecture and engineering decisions

ChoiceForm is an experimental interactive-question interface for MCP-compatible hosts. The public repository contains a small, dependency-free Node.js prototype and a separate static design playground.

## Design goals

- Replace numbered text replies with actionable controls.
- Preserve the user's ability to add context and skip optional questions.
- Submit answers as a single confirmed message.
- Keep the public demo usable without credentials or backend services.

## Components

| Layer | Responsibility |
| --- | --- |
| server.js | HTTP transport, MCP tool and resource discovery, form validation |
| public/form.html | Runtime UI, choice controls, answer formatting, experimental host bridge |
| docs/index.html | Responsive project presentation |
| docs/builder.html | Visual authoring and preview |
| docs/assets/studio-storage.js | Templates, JSON import and local draft storage |
| docs/assets/studio-library.js | Searchable local snapshots |
| tests/ | Unit, HTTP and browser checks |

## Data flow

1. A client supplies a title and structured questions.
2. The server validates question types, identifiers, lengths and choice counts.
3. The UI renders the schema and collects selected values and comments.
4. The preview formats the response locally. Host submission is an experimental integration and requires independent end-to-end verification.

## Constraints and tradeoffs

The prototype supports one to ten questions, up to eight choices per selection question, and no server-side persistence. The static Studio stores drafts and copies in browser localStorage. There is no account synchronization. The 40-item library limit is intentional; browser quotas may be lower. JSON import validates the editable representation; internal IDs can be regenerated when exported. Do not use the unauthenticated server to collect confidential data over public networks.

## Verification

Run the unit tests with npm test. The HTTP smoke test checks initialize, tool discovery, resource reading and tool invocation. Browser checks cover responsive width, selection, submit/skip, authoring and library interactions; see README for commands. These checks do not certify live ChatGPT host integration.

## Next steps

- End-to-end host integration and authenticated transport.
- Improve accessibility and error handling through independent audits.
- Preserve complete imported metadata and add migration tests.
- Consider a shared schema module and packaged distribution after compatibility testing.
