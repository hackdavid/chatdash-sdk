# Changelog

All notable changes to the chatdash clients. Each package uses independent
[SemVer](https://semver.org); releases are tagged `js-vX.Y.Z` / `py-vX.Y.Z` /
`mcp-vX.Y.Z`.

## chatdash (npm) — Node/TypeScript

### 0.1.0 — unreleased
- Initial thin client over the chatdash `/v1` API: `send`, `preview`, `parse`,
  `capabilities`, `health`. Single API key via `x-api-key`; sends
  `x-chatdash-client: sdk-ts/<version>`.

## chatdash (PyPI) — Python

### 0.1.0 — unreleased
- Initial thin `httpx` client: `send`, `preview`, `parse`, `capabilities`,
  `health`. Single API key via `x-api-key`; sends `x-chatdash-client: sdk-py/<version>`.

## chatdash-mcp-server (npm) — MCP launcher

### 0.1.0 — unreleased
- Thin, transparent stdio→remote bridge to `https://chatdash.dev/mcp` for MCP
  clients that can only launch a local command. Keyless → the public `/mcp/demo`;
  `CHATDASH_API_KEY` → `/mcp`. No local engine, no credentials held; refuses
  plaintext. Sends `x-chatdash-client: mcp-launcher/<version>`.
