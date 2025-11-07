import axios from "axios";

const SUPPORTED_METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseJsonObject(value, fieldName) {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) {
      return undefined;
    }

    try {
      const parsed = JSON.parse(trimmed);
      if (!isPlainObject(parsed)) {
        throw new Error(`${fieldName} must be a JSON object.`);
      }
      return parsed;
    } catch (error) {
      const message = error?.message || "Invalid JSON.";
      throw Object.assign(new Error(`Invalid JSON for ${fieldName}: ${message}`), {
        status: 400
      });
    }
  }

  if (isPlainObject(value)) {
    return value;
  }

  throw Object.assign(new Error(`${fieldName} must be a JSON object.`), { status: 400 });
}

function normalizeHeaders(rawHeaders) {
  if (!rawHeaders) {
    return {};
  }

  const normalized = {};

  if (typeof rawHeaders.forEach === "function") {
    rawHeaders.forEach((value, key) => {
      normalized[key] = value;
    });
    return normalized;
  }

  for (const [key, value] of Object.entries(rawHeaders)) {
    normalized[key] = value;
  }

  return normalized;
}

function parseResponseData(data, headers = {}) {
  const headerValue =
    headers["content-type"] ||
    headers["Content-Type"] ||
    headers["CONTENT-TYPE"] ||
    "";
  const contentType = String(headerValue || "").toLowerCase();

  const tryParseJsonString = (payload) => {
    const text = typeof payload === "string" ? payload.trim() : "";
    if (!text) {
      return "";
    }

    if (
      contentType.includes("json") ||
      text.startsWith("{") ||
      text.startsWith("[")
    ) {
      try {
        return JSON.parse(text);
      } catch {
        return text;
      }
    }

    return text;
  };

  if (typeof data === "string") {
    return tryParseJsonString(data);
  }

  if (Buffer.isBuffer(data)) {
    return tryParseJsonString(data.toString("utf8"));
  }

  if (data instanceof ArrayBuffer) {
    return tryParseJsonString(Buffer.from(data).toString("utf8"));
  }

  if (typeof ArrayBuffer !== "undefined" && ArrayBuffer.isView?.(data)) {
    return tryParseJsonString(Buffer.from(data.buffer).toString("utf8"));
  }

  return data;
}

const manifest = {
  type: "httpsRequest",
  label: "Node Name",
  async run(node, context = { vars: {}, logs: [] }) {
    const data = node?.data || {};
    const url = (data.url || "").trim();

    if (!url) {
      throw Object.assign(new Error("HTTPS Request node is missing a URL."), {
        status: 400
      });
    }

    if (!url.toLowerCase().startsWith("https://")) {
      throw Object.assign(new Error("HTTPS Request URL must start with https://"), {
        status: 400
      });
    }

    const method = (data.method || "GET").toUpperCase();

    if (!SUPPORTED_METHODS.has(method)) {
      throw Object.assign(
        new Error(
          `Unsupported HTTP method "${method}". Use one of: ${Array.from(SUPPORTED_METHODS).join(", ")}.`
        ),
        { status: 400 }
      );
    }

    const headers = parseJsonObject(data.headers, "headers");
    const query = parseJsonObject(data.query, "query");
    const body = parseJsonObject(data.body, "body");

    const axiosConfig = {
      url,
      method,
      timeout: 30_000,
      validateStatus: () => true
    };

    if (headers) {
      axiosConfig.headers = headers;
    }

    if (query) {
      axiosConfig.params = query;
    }

    if (body && method !== "GET") {
      axiosConfig.data = body;
    }

    let response;

    try {
      response = await axios.request(axiosConfig);
    } catch (error) {
      const message = error?.message || "Unknown HTTPS request failure.";
      throw Object.assign(new Error(`HTTPS request failed: ${message}`), {
        status: 502
      });
    }

    const normalizedHeaders = normalizeHeaders(response.headers);
    const parsedData = parseResponseData(response.data, normalizedHeaders);

    const responsePayload = {
      status: response.status,
      headers: normalizedHeaders,
      data: parsedData
    };

    const displayName = (data.displayName || "").trim() || "Node Name";
    const logSummary = `${displayName}: ${method} ${url} -> ${response.status}`;
    const contextKey = `${node?.id || "httpsRequest"}_response`;
    const errorMessage =
      response.status >= 400 ? `Request returned status ${response.status}` : null;

    // Optionally return the result to the next node / Output by setting aiOutput
    let returnedText = null;
    if (data?.returnResult !== false) {
      if (typeof parsedData === "string") {
        returnedText = parsedData;
      } else {
        try {
          returnedText = JSON.stringify(parsedData, null, 2);
        } catch {
          returnedText = String(parsedData);
        }
      }
    }

    const nextContext = {
      ...context,
      vars: {
        ...context.vars,
        lastHttpsResponse: responsePayload,
        [contextKey]: responsePayload,
        ...(returnedText
          ? {
              aiOutput: returnedText,
              lastOutput: returnedText
            }
          : {})
      },
      logs: [...(context.logs || []), logSummary]
    };

    return {
      context: nextContext,
      result: {
        ...responsePayload,
        error: errorMessage
      }
    };
  }
};

export default manifest;
