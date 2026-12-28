/**
 * Exports the OpenCode session for this project as a readable Markdown transcript.
 *
 * - Reads OpenCode's own raw `session export` JSON (via spawnSync, so UTF-8 is preserved).
 * - Reproduces every user message, assistant reply, tool call and tool result verbatim.
 * - Hidden model reasoning traces are not part of the visible chat and are omitted.
 * - Adds only headings/timestamps/code fences for readability; it never rewrites content.
 *
 * Usage:
 *   node scripts/export-chat.mjs [sessionId] [outputPath]
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OPENCODE =
  process.env.OPENCODE_BIN ??
  join(process.env.APPDATA ?? '', 'npm', 'node_modules', '@opencode', 'cli', 'bin', 'opencode.exe');
const DEFAULT_READABLE = join(ROOT, 'ai-chats', '2026-12-28-filesure-opencode-chat.md');
const DEFAULT_FULL = join(ROOT, 'ai-chats', '2026-12-28-filesure-opencode-chat-with-tools.md');

function runOpenCode(args) {
  const result = spawnSync(OPENCODE, args, {
    cwd: ROOT,
    encoding: 'buffer',
    maxBuffer: 256 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`opencode ${args.join(' ')} failed: ${result.stderr?.toString('utf8')}`);
  }
  return result.stdout.toString('utf8').replace(/^\uFEFF/, '');
}

function findSessionId() {
  const list = runOpenCode(['session', 'list']);
  const first = list.split(/\r?\n/).find((line) => line.trim());
  if (!first) throw new Error('No OpenCode sessions found for this project.');
  return first.split(/\t/)[0].trim();
}

function ist(ms) {
  if (!ms) return '';
  try {
    return `${new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'medium',
    }).format(new Date(ms))} IST`;
  } catch {
    return new Date(ms).toISOString();
  }
}

function longestBacktickRun(text) {
  let longest = 0;
  let current = 0;
  for (const char of text) {
    if (char === '`') {
      current += 1;
      if (current > longest) longest = current;
    } else {
      current = 0;
    }
  }
  return longest;
}

function codeBlock(text, language = 'text') {
  const value = String(text ?? '').replace(/\r\n/g, '\n').replace(/\n+$/, '');
  const fence = '`'.repeat(Math.max(3, longestBacktickRun(value) + 1));
  return `${fence}${language}\n${value}\n${fence}`;
}

function languageForPath(path = '') {
  const ext = String(path).toLowerCase().split('.').pop();
  const map = {
    ts: 'ts',
    tsx: 'tsx',
    js: 'js',
    mjs: 'js',
    json: 'json',
    css: 'css',
    html: 'html',
    md: 'markdown',
    svg: 'xml',
    mdx: 'mdx',
  };
  return map[ext] ?? 'text';
}

function outputsFrom(content) {
  if (content === undefined || content === null) return '';
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return JSON.stringify(content, null, 2);
  return content
    .map((item) => {
      if (item && typeof item === 'object' && item.type === 'text') return String(item.text ?? '');
      return JSON.stringify(item, null, 2);
    })
    .filter(Boolean)
    .join('\n');
}

function renderToolCall(call) {
  const state = call.state ?? {};
  const input = state.input ?? {};
  const lines = [`### Tool call · \`${call.name}\`${state.status ? ` · ${state.status}` : ''}`];

  if (call.name === 'shell') {
    lines.push('**Command**', codeBlock(input.command ?? '', 'powershell'));
    if (input.workdir) lines.push(`Working directory: \`${input.workdir}\``);
  } else if (call.name === 'write') {
    lines.push(`**File:** \`${input.path ?? ''}\``, codeBlock(input.content ?? '', languageForPath(input.path)));
  } else if (call.name === 'edit') {
    lines.push(`**File:** \`${input.path ?? ''}\``);
    if (input.replaceAll !== undefined) lines.push(`replaceAll: ${input.replaceAll}`);
    if (input.oldString !== undefined) lines.push('**Old text**', codeBlock(input.oldString, languageForPath(input.path)));
    if (input.newString !== undefined) lines.push('**New text**', codeBlock(input.newString, languageForPath(input.path)));
  } else if (call.name === 'read') {
    const bits = [`**Path:** \`${input.path ?? ''}\``];
    if (input.offset !== undefined) bits.push(`offset ${input.offset}`);
    if (input.limit !== undefined) bits.push(`limit ${input.limit}`);
    lines.push(bits.join(' · '));
  } else if (call.name === 'execute') {
    lines.push('**Code**', codeBlock(input.code ?? input.expression ?? JSON.stringify(input, null, 2), 'js'));
  } else if (call.name === 'webfetch') {
    lines.push(`**URL:** ${input.url ?? ''}`, codeBlock(JSON.stringify(input, null, 2), 'json'));
  } else if (Object.keys(input).length > 0) {
    lines.push('**Input**', codeBlock(JSON.stringify(input, null, 2), 'json'));
  }

  const output = outputsFrom(state.content);
  if (output) lines.push('**Result**', codeBlock(output, 'text'));
  if (state.error) {
    lines.push(
      '**Error**',
      codeBlock(typeof state.error === 'string' ? state.error : JSON.stringify(state.error, null, 2), 'text'),
    );
  }
  return lines.join('\n\n');
}

function toolSummaryCounts(tools) {
  const counts = new Map();
  for (const tool of tools) counts.set(tool.name, (counts.get(tool.name) ?? 0) + 1);
  return Array.from(counts.entries())
    .map(([name, count]) => `${name} ×${count}`)
    .join(', ');
}

function renderAssistant(message, mode) {
  const chunks = [];
  const createdAt = message.time?.created;
  let wroteHeader = false;
  const ensureHeader = () => {
    if (wroteHeader) return;
    wroteHeader = true;
    chunks.push(`## Assistant${createdAt ? ` · ${ist(createdAt)}` : ''}`);
  };

  const items = message.content ?? [];
  if (mode === 'readable') {
    const texts = items
      .filter((item) => item.type === 'text')
      .map((item) => String(item.text ?? '').trim())
      .filter(Boolean);
    const tools = items.filter((item) => item.type === 'tool');
    if (texts.length === 0 && tools.length === 0) return '';
    ensureHeader();
    if (texts.length > 0) chunks.push(texts.join('\n\n'));
    if (tools.length > 0) {
      chunks.push(
        `*Tool activity: ${tools.length} call${tools.length === 1 ? '' : 's'} (${toolSummaryCounts(tools)}). Full inputs and outputs are in the trace file.*`,
      );
    }
    return chunks.join('\n\n');
  }

  for (const item of items) {
    if (item.type === 'text') {
      ensureHeader();
      chunks.push(String(item.text ?? '').trim());
    } else if (item.type === 'tool') {
      ensureHeader();
      chunks.push(renderToolCall(item));
    } else if (item.type === 'reasoning') {
      // Hidden chain-of-thought is not shown in the chat UI and is intentionally omitted.
    }
  }
  return chunks.join('\n\n');
}

function renderTranscript(exported, mode = 'full') {
  const { info, messages } = exported;
  const model = info.model ? `${info.model.providerID ?? ''}/${info.model.id ?? info.model.modelID ?? ''}` : 'unknown';
  const userCount = messages.filter((message) => message.type === 'user').length;
  const assistantCount = messages.filter((message) => message.type === 'assistant').length;
  const toolCount = messages
    .filter((message) => message.type === 'assistant')
    .reduce((sum, message) => sum + (message.content ?? []).filter((item) => item.type === 'tool').length, 0);

  const readable = mode === 'readable';
  const parts = [
    readable
      ? '# AI chat transcript — FileSure take-home (OpenCode)'
      : '# AI chat transcript — FileSure take-home (OpenCode) — full trace with tool inputs and outputs',
    '',
    `- **Session:** \`${info.id}\``,
    `- **Title:** ${info.title ?? 'Untitled session'}`,
    `- **Agent / model:** ${info.agent ?? 'build'} · \`${model}\``,
    `- **Turns in this session:** ${userCount} user messages · ${assistantCount} assistant messages · ${toolCount} tool calls`,
    `- **Exported:** ${ist(Date.now())}`,
    '- **Source:** OpenCode raw session export (`opencode session export`), converted to Markdown by `scripts/export-chat.mjs`',
    '',
    readable
      ? '> **How to read this export.** Every user message and every assistant reply from the OpenCode session is reproduced verbatim below, in order. Each assistant turn also notes how many tools it used. Tool inputs, tool outputs and hidden model reasoning are not part of the conversation text shown in the chat interface; the complete trace with every tool call and result is in `2026-12-28-filesure-opencode-chat-with-tools.md` in this folder. OpenCode does not provide public share links, so these Markdown files are the chat record. No message has been edited or rewritten.'
      : '> **How to read this export.** This is the complete trace from the OpenCode session used for this project: every user message, assistant reply, tool call, tool input and tool result is reproduced verbatim. Headings, timestamps and code fences were added only so the transcript is readable. Hidden model reasoning traces are not shown in the chat interface and are omitted. No message or tool content has been edited. A shorter conversation-only view is in `2026-12-28-filesure-opencode-chat.md`.',
    '',
    '---',
    '',
  ];

  for (const message of messages) {
    const createdAt = message.time?.created;
    if (message.type === 'user') {
      parts.push(`## User${createdAt ? ` · ${ist(createdAt)}` : ''}`, '', String(message.text ?? '').trim(), '', '---', '');
    } else if (message.type === 'assistant') {
      const rendered = renderAssistant(message, mode);
      if (rendered.trim()) parts.push(rendered, '', '---', '');
    }
  }

  return `${parts.join('\n').replace(/\n{4,}/g, '\n\n\n').trimEnd()}\n`;
}

const args = process.argv.slice(2);
const sessionId = args.find((arg) => arg.startsWith('ses_')) || findSessionId();
const exported = JSON.parse(runOpenCode(['session', 'export', sessionId]));

const readablePath = DEFAULT_READABLE;
const fullPath = DEFAULT_FULL;
const readable = renderTranscript(exported, 'readable');
const full = renderTranscript(exported, 'full');
mkdirSync(dirname(readablePath), { recursive: true });
writeFileSync(readablePath, readable, 'utf8');
writeFileSync(fullPath, full, 'utf8');

console.log(`Session ${sessionId} — ${exported.messages?.length ?? 0} exported messages`);
console.log(`Readable chat: ${readablePath} (${readable.length.toLocaleString()} characters)`);
console.log(`Full trace:    ${fullPath} (${full.length.toLocaleString()} characters)`);
