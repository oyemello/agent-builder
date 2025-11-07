const manifest = {
  type: "chatGpt",
  label: "ChatGPT",
  async run(node, context = { vars: {}, logs: [] }) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw Object.assign(
        new Error("Server is missing OPENAI_API_KEY. Set it in your environment."),
        { status: 500 }
      );
    }

    const systemPrompt =
      (node?.data?.systemPrompt ?? "You are a helpful assistant.").trim();
    const model = (node?.data?.model ?? "gpt-4o-mini").trim() || "gpt-4o-mini";
    const userText = (context?.vars?.userText ?? "").trim();
    const fredContext = buildFredContext(context);
    const httpContext = buildHttpContext(context);

    let aiOutput = "";

    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            fredContext
              ? {
                  role: "system",
                  content: `Additional context from FRED MCP:\n${fredContext}`
                }
              : null,
            httpContext
              ? {
                  role: "system",
                  content: `Additional context from HTTPS Request:\n${httpContext}`
                }
              : null,
            { role: "user", content: userText }
          ].filter(Boolean)
        })
      });

      if (!response.ok) {
        const errorBody = await safeJson(response);
        throw new Error(
          `OpenAI request failed with status ${response.status}${
            errorBody?.error?.message ? ` - ${errorBody.error.message}` : ""
          }`
        );
      }

      const data = await response.json();
      aiOutput =
        data?.choices?.[0]?.message?.content?.trim() ?? "(No text returned)";
    } catch (error) {
      aiOutput = `OpenAI call failed: ${error.message}`;
    }

    const nextContext = {
      ...context,
      vars: {
        ...context.vars,
        aiOutput,
        lastOutput: aiOutput,
        chatGptModel: model
      },
      logs: [
        ...(context.logs || []),
        "ChatGPT agent executed."
      ]
    };

    return { context: nextContext };
  }
};

async function safeJson(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export default manifest;

function buildFredContext(context = {}) {
  const vars = context?.vars || {};
  if (vars.fredError) {
    return `Unable to retrieve FRED data.\nError: ${vars.fredError}\nSeries: ${
      vars.fredSeriesId || "unknown"
    }`;
  }

  const observations = Array.isArray(vars.fredObservations)
    ? vars.fredObservations
    : [];

  if (observations.length > 0) {
    const first = observations[0];
    const last = observations[observations.length - 1];
    const preview = observations
      .slice(-5)
      .map((entry) => `${entry.date}: ${entry.value}`)
      .join("\n");

    return [
      `Series: ${vars.fredSeriesId || "unknown"}`,
      `Observations: ${vars.fredObservationsCount || observations.length}`,
      first?.date && last?.date
        ? `Range: ${first.date} to ${last.date}`
        : null,
      last?.value
        ? `Latest Value (${last.date || "unknown date"}): ${last.value}`
        : null,
      preview ? `Recent Values:\n${preview}` : null
    ]
      .filter(Boolean)
      .join("\n");
  }

  if (vars.fredValue != null) {
    return [
      `Series: ${vars.fredSeriesId || "unknown"}`,
      `Value: ${vars.fredValue}`,
      vars.fredValueDate ? `As of: ${vars.fredValueDate}` : null
    ]
      .filter(Boolean)
      .join("\n");
  }

  return "";
}

function buildHttpContext(context = {}) {
  const vars = context?.vars || {};
  const r = vars.lastHttpsResponse;
  if (!r || typeof r !== "object") return "";

  const safeStringify = (value, space = 2, fallback = "") => {
    try {
      if (typeof value === "string") return value;
      return JSON.stringify(value ?? {}, null, space);
    } catch {
      return fallback || String(value ?? "");
    }
  };

  const truncate = (text, max = 2000) =>
    typeof text === "string" && text.length > max
      ? text.slice(0, max) + "\n... [truncated]"
      : text;

  const statusLine = `Status: ${r.status ?? "n/a"}`;
  const headersText = truncate(safeStringify(r.headers, 2, ""), 1200);
  const dataText = truncate(safeStringify(r.data, 2, ""), 2000);

  return [
    statusLine,
    headersText ? `Headers:\n${headersText}` : null,
    dataText ? `Data:\n${dataText}` : null
  ]
    .filter(Boolean)
    .join("\n");
}
