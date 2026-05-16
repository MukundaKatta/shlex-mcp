# shlex-mcp

[![npm](https://img.shields.io/npm/v/@mukundakatta/shlex-mcp.svg)](https://www.npmjs.com/package/@mukundakatta/shlex-mcp)
[![mcp](https://img.shields.io/badge/protocol-MCP-blue.svg)](https://modelcontextprotocol.io)

MCP server: split shell-style command strings into argv, and quote
arguments for safe shell interpolation. POSIX rules, no deps. Behavior
matches Python's `shlex.split` / `shlex.quote`.

## Tools

- `split` — `'ls -la "/tmp/with space"'` → `["ls", "-la", "/tmp/with space"]`
- `quote` — `"it's"` → `'\''it'\''s'\''` (POSIX-safe single quoting)

## Configure

```json
{ "mcpServers": { "shlex": { "command": "npx", "args": ["-y", "@mukundakatta/shlex-mcp"] } } }
```

## License

MIT.
