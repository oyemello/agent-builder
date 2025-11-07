import { callMcpTool } from "../../mcp/client.js";

const manifest = {
  type: "mcpConnector",
  label: "MCP Connector",
  async run(node, context = { vars: {}, logs: [] }) {
    const data = node?.data || {};
    const {
      serverUrl,
      transportType = "http-mcp",
      selectedTools = [],
      timeoutMs = 60000,
      retryAttempts = 2,
      runtimeCredentials = {}
    } = data;

    if (!serverUrl) {
      const nextContext = appendLog(context, "MCP connector skipped: server URL missing.");
      return {
        context: nextContext,
        result: {
          status: "skipped",
          error: "Server URL missing."
        }
      };
    }

    if (!["http", "http-mcp"].includes(transportType)) {
      const nextContext = appendLog(
        context,
        `MCP transport ${transportType} not supported by server runtime.`
      );
      return {
        context: nextContext,
        result: {
          status: "error",
          error: `Transport ${transportType} not supported.`
        }
      };
    }

    if (selectedTools.length === 0) {
      const nextContext = appendLog(context, "MCP connector configured with no tools.");
      return {
        context: nextContext,
        result: {
          status: "noop",
          message: "No tools selected."
        }
      };
    }

    const outputs = [];
    const errors = [];

    const headers = buildAuthHeaders(runtimeCredentials);

    for (const toolName of selectedTools) {
      try {
        let toolResult;

        if (transportType === "http-mcp") {
          toolResult = await callMcpTool({
            url: serverUrl,
            toolName,
            headers,
            timeoutMs,
            retryAttempts,
            context
          });
        } else {
          toolResult = await invokeHttpTool({
            serverUrl,
            toolName,
            timeoutMs,
            retryAttempts,
            headers,
            context
          });
        }

        outputs.push({
          tool: toolName,
          response: toolResult
        });
      } catch (error) {
        errors.push({
          tool: toolName,
          message: error.message
        });
      }
    }

    const nextContext = appendLog(
      {
        ...context,
        vars: {
          ...context.vars,
          mcp: {
            ...(context.vars?.mcp || {}),
            [node.id]: {
              serverUrl,
              transportType,
              outputs,
              errors
            }
          }
        }
      },
      `Executed MCP tools: ${selectedTools.join(", ")}`
    );

    return {
      context: nextContext,
      result: {
        status: errors.length ? "partial" : "success",
        outputs,
        errors
      }
    };
  }
};

function appendLog(context, message) {
  return {
    ...context,
    logs: [...(context.logs || []), message]
  };
}

async function invokeHttpTool({
  serverUrl,
  toolName,
  timeoutMs,
  retryAttempts,
  headers = {},
  context
}) {
  const url = buildToolUrl(serverUrl, toolName);
  const finalHeaders = {
    "Content-Type": "application/json",
    ...headers
  };

  let lastError = null;

  for (let attempt = 0; attempt <= retryAttempts; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: finalHeaders,
        signal: controller.signal,
        body: JSON.stringify({
          context: context.vars || {},
          logs: context.logs || [],
          timestamp: new Date().toISOString()
        })
      });
      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} when invoking tool ${toolName}`);
      }

      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        return await response.json();
      }
      return await response.text();
    } catch (error) {
      clearTimeout(timeout);
      lastError = error;
      if (attempt === retryAttempts) break;
    }
  }

  throw lastError || new Error(`Failed to invoke tool ${toolName}.`);
}

function buildToolUrl(serverUrl, toolName) {
  try {
    const base = new URL(serverUrl);
    base.pathname = base.pathname.replace(/\/$/, "");
    base.pathname += `/tools/${encodeURIComponent(toolName)}`;
    return base.toString();
  } catch {
    return `${serverUrl.replace(/\/$/, "")}/tools/${encodeURIComponent(toolName)}`;
  }
}

function buildAuthHeaders(credentials = {}) {
  const headers = {};
  if (credentials.apiKey) {
    headers["x-api-key"] = credentials.apiKey;
    if (!headers.Authorization) {
      headers.Authorization = `Bearer ${credentials.apiKey}`;
    }
  }
  if (credentials.token) {
    headers.Authorization = `Bearer ${credentials.token}`;
  }
  return headers;
}

export default manifest;
