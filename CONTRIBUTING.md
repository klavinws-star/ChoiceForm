# Contribution guide

ChoiceForm is a local MCP Apps prototype. Use synthetic questionnaire data when reproducing a problem.

## Local setup

Use Node.js 20+ (Node.js 22+ for browser checks).

```sh
node server.js
```

Open http://localhost:8787. The public browser demo processes answers locally; it does not demonstrate a complete ChatGPT submission round trip.

## Reporting problems

- Identify the affected surface: form, Studio, HTTP server or MCP integration.
- Include a minimal synthetic example, expected behavior, actual behavior, browser and Node.js versions.
- Preserve single/multiple choice behavior, optional questions, free-text details and the explicit confirmation step.
- Do not share real answers, credentials or private logs.
- The prototype has no authentication; do not expose it directly to the internet.

## Verification

```sh
npm test
node tests/browser-check.mjs --showcase-only
node tests/browser-check.mjs --builder-only --polish-only --no-screenshots
```

With the local server running, execute `node tests/http-check.mjs`. Browser checks require Chrome. For UI changes, manually check keyboard navigation, narrow layouts and dark/light themes. Report which checks actually ran; local smoke tests do not establish full ChatGPT integration.

See [architecture](docs/architecture.md), [installation](docs/installation.md) and [security](SECURITY.md).
