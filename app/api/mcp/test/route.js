import { listMcpTools } from "../../../../lib/mcp/client.js";

export async function POST(request) {
  try {
    const payload = await request.json();
    const {
      serverUrl,
      transportType = "http-mcp",
      timeoutMs = 60000,
      retryAttempts = 2,
      credentials = {}
    } = payload || {};

    if (!serverUrl || typeof serverUrl !== "string") {
      return Response.json(
        { ok: false, error: "Server URL is required to test MCP connection." },
        { status: 400 }
      );
    }

    if (!["http", "sse", "stdio", "http-mcp"].includes(transportType)) {
      return Response.json(
        { ok: false, error: `Unsupported transport type: ${transportType}` },
        { status: 400 }
      );
    }

    if (transportType === "sse" || transportType === "stdio") {
      return Response.json(
        {
          ok: false,
          error:
            "SSE and STDIO transports require a dedicated bridge. This prototype currently supports HTTP transports only."
        },
        { status: 400 }
      );
    }

    if (transportType === "http-mcp") {
      try {
        const tools = await listMcpTools({
          url: serverUrl,
          headers: buildAuthHeaders(credentials),
          timeoutMs
        });

        return Response.json({
          ok: true,
          message: "Connected to MCP server.",
          tools
        });
      } catch (error) {
        return Response.json(
          {
            ok: false,
            error: error.message || "Failed to query MCP server."
          },
          { status: 502 }
        );
      }
    }

    // Raw HTTP fallback (legacy behaviour).
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    let response;
    let tools = [];
    try {
      response = await fetch(serverUrl, {
        method: "GET",
        headers: buildAuthHeaders(credentials),
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (!response.ok && retryAttempts > 0) {
        for (let attempt = 1; attempt <= retryAttempts; attempt += 1) {
          const retrySignalController = new AbortController();
          const retryTimeout = setTimeout(
            () => retrySignalController.abort(),
            timeoutMs
          );
          try {
            response = await fetch(serverUrl, {
              method: "GET",
              headers: buildAuthHeaders(credentials),
              signal: retrySignalController.signal
            });
            clearTimeout(retryTimeout);
            if (response.ok) break;
          } catch {
            clearTimeout(retryTimeout);
          }
        }
      }

      if (!response?.ok) {
        throw new Error(`HTTP ${response?.status || "ERR"} when contacting MCP server.`);
      }

      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const body = await response.json();
        const maybeTools = extractToolList(body);
        if (maybeTools?.length) {
          tools = maybeTools;
        }
      }

      if (tools.length === 0) {
        const toolsEndpoint = new URL(serverUrl);
        toolsEndpoint.pathname = toolsEndpoint.pathname.replace(/\/$/, "");
        toolsEndpoint.pathname += "/tools";

        const toolsResponse = await fetch(toolsEndpoint.toString(), {
          method: "GET",
          headers: buildAuthHeaders(credentials)
        });
        if (toolsResponse.ok) {
          const json = await toolsResponse.json();
          const maybeTools = extractToolList(json);
          if (maybeTools?.length) {
            tools = maybeTools;
          }
        }
      }

      return Response.json({
        ok: true,
        message: `Connected to MCP server.`,
        tools
      });
    } catch (error) {
      return Response.json(
        {
          ok: false,
          error: error.message || "Failed to connect to MCP server."
        },
        { status: 502 }
      );
    }
  } catch (error) {
    return Response.json(
      { ok: false, error: error.message || "Invalid request payload." },
      { status: 400 }
    );
  }
}

function buildAuthHeaders(credentials = {}) {
  const headers = {};
  if (credentials.apiKey) {
    headers["x-api-key"] = credentials.apiKey;
    headers.Authorization = `Bearer ${credentials.apiKey}`;
  }
  if (credentials.token) {
    headers.Authorization = `Bearer ${credentials.token}`;
  }
  return headers;
}

function extractToolList(body) {
  if (!body) return [];
  if (Array.isArray(body.tools)) {
    return body.tools
      .map((item) => {
        if (typeof item === "string") return item;
        if (typeof item?.name === "string") return item.name;
        return null;
      })
      .filter(Boolean);
  }
  if (Array.isArray(body)) {
    return body
      .map((item) => {
        if (typeof item === "string") return item;
        if (typeof item?.name === "string") return item.name;
        return null;
      })
      .filter(Boolean);
  }
  return [];
}
