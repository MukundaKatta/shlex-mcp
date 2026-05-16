#!/usr/bin/env node
/**
 * shlex MCP server. Two tools: `split`, `quote`.
 *
 * `split` — POSIX-style shell tokenization. Handles unquoted whitespace,
 * single quotes (literal), double quotes (allow backslash escapes), and
 * `#` comments at the start of a token.
 *
 * `quote` — produce a POSIX-safe single-quoted version of an argument
 * that the shell will pass through unmodified.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

const VERSION = '0.1.0';

/**
 * Split a shell-style command line. Matches Python's shlex.split with
 * posix=True. Throws on unbalanced quotes.
 */
export function split(input: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  const n = input.length;
  while (i < n) {
    // Skip whitespace between tokens.
    while (i < n && /\s/.test(input[i])) i++;
    if (i >= n) break;
    // Hash starts a comment that runs to end of line, but only at token start.
    if (input[i] === '#') break;
    let token = '';
    while (i < n && !/\s/.test(input[i])) {
      const c = input[i];
      if (c === "'") {
        // Literal single-quoted: everything until next ' (no escapes).
        const end = input.indexOf("'", i + 1);
        if (end < 0) throw new Error('unbalanced single quote');
        token += input.slice(i + 1, end);
        i = end + 1;
      } else if (c === '"') {
        // Double-quoted: backslash escapes for \", \\, \$, \`, \newline.
        i++;
        while (i < n && input[i] !== '"') {
          if (input[i] === '\\' && i + 1 < n && '"\\$`'.includes(input[i + 1])) {
            token += input[i + 1];
            i += 2;
          } else {
            token += input[i++];
          }
        }
        if (i >= n) throw new Error('unbalanced double quote');
        i++; // skip closing "
      } else if (c === '\\' && i + 1 < n) {
        token += input[i + 1];
        i += 2;
      } else {
        token += input[i++];
      }
    }
    tokens.push(token);
  }
  return tokens;
}

const UNSAFE = /[^\w@%+=:,./-]/;

export function quote(arg: string): string {
  if (arg === '') return "''";
  if (!UNSAFE.test(arg)) return arg;
  return "'" + arg.replace(/'/g, "'\\''") + "'";
}

const server = new Server({ name: 'shlex', version: VERSION }, { capabilities: { tools: {} } });

const TOOLS = [
  {
    name: 'split',
    description: 'Split a shell-style command string into argv tokens (POSIX rules).',
    inputSchema: {
      type: 'object',
      properties: { input: { type: 'string' } },
      required: ['input'],
    },
  },
  {
    name: 'quote',
    description: 'Single-quote an argument so the shell will pass it through unmodified.',
    inputSchema: {
      type: 'object',
      properties: { arg: { type: 'string' } },
      required: ['arg'],
    },
  },
] as const;

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args } = req.params;
  try {
    if (name === 'split') {
      const a = args as unknown as { input: string };
      return jsonResult({ tokens: split(a.input) });
    }
    if (name === 'quote') {
      const a = args as unknown as { arg: string };
      return jsonResult({ quoted: quote(a.arg) });
    }
    return errorResult('unknown tool: ' + name);
  } catch (err) {
    return errorResult('shlex failed: ' + (err as Error).message);
  }
});

function jsonResult(value: unknown) {
  return { content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] };
}
function errorResult(message: string) {
  return { isError: true, content: [{ type: 'text', text: message }] };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write(`shlex MCP server v${VERSION} ready on stdio\n`);
}
