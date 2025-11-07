const LIST_METHODS = ["tools/list", "list_tools", "mcp.tools.list"];
const CALL_METHODS = ["tools/call", "call_tool", "mcp.tools.call"];
let requestCounter = 1;

function buildArguments(context = {}) {
  return {
    context: context.vars || {},
    logs: context.logs || [],
    timestamp: new Date().toISOString()
  };
}

export async function listMcpTools({ url, headers = {}, timeoutMs = 10000 }) {
  let lastError = null;

  for (const method of LIST_METHODS) {
    const payload = {
      jsonrpc: "2.0",
      id: getRequestId(),
      method
    };

    try {
      const body = await sendJsonRpc(url, headers, timeoutMs, payload);
      const tools = extractTools(body);
      if (tools.length > 0) {
        return tools;
      }
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error("Tool list request failed.");
}

export async function callMcpTool({
  url,
  toolName,
  headers = {},
  timeoutMs = 10000,
  retryAttempts = 0,
  context = {}
}) {
  let lastError = null;

  for (let attempt = 0; attempt <= retryAttempts; attempt += 1) {
    for (const method of CALL_METHODS) {
      const payload = {
        jsonrpc: "2.0",
        id: getRequestId(),
        method,
        params: {
          name: toolName,
          arguments: buildArguments(context)
        }
      };

      try {
        const body = await sendJsonRpc(url, headers, timeoutMs, payload);
        return body;
      } catch (error) {
        lastError = error;
      }
    }
  }

  throw lastError || new Error(`Unable to invoke MCP tool ${toolName}.`);
}

function extractTools(body) {
  if (!body) return [];

  const candidates = [
    body?.result?.tools,
    body?.tools,
    body?.result,
    body
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      const names = candidate.map(normalizeToolName).filter(Boolean);
      if (names.length > 0) {
        return names;
      }
    }
  }

  const records = body?.result?.tools ?? body?.tools;
  if (records && typeof records === "object") {
    return Object.keys(records);
  }

  return [];
}

function normalizeToolName(entry) {
  if (typeof entry === "string") return entry;
  if (entry?.name && typeof entry.name === "string") return entry.name;
  return null;
}

async function safeJson(response) {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

async function sendJsonRpc(url, headers, timeoutMs, payload) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...headers
      },
      signal: controller.signal,
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} during MCP request.`);
    }

    const body = await safeJson(response);
    if (body?.error) {
      throw new Error(body.error.message || "MCP server returned an error.");
    }

    return body?.result ?? body;
  } finally {
    clearTimeout(timeout);
  }
}

function getRequestId() {
  requestCounter += 1;
  return requestCounter;
}
