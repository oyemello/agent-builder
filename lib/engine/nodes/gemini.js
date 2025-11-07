const manifest = {
  type: "gemini",
  label: "Gemini",
  async run(node, context = { vars: {}, logs: [] }) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw Object.assign(
        new Error("Server is missing GEMINI_API_KEY. Set it in your environment."),
        { status: 500 }
      );
    }

    const systemPrompt =
      (node?.data?.systemPrompt ?? "You are a helpful assistant.").trim();
    const userText = (context?.vars?.userText ?? "").trim();
    const fredContext = buildFredContext(context);
    const merged = [
      `SYSTEM PROMPT:\n${systemPrompt}`,
      fredContext ? `FRED MCP CONTEXT:\n${fredContext}` : "",
      `USER INPUT:\n${userText}`
    ]
      .filter(Boolean)
      .join("\n\n");

    let aiOutput = "";
    let lastFailure = null;

    const modelsToTry = Array.from(
      new Set([
        "gemini-1.5-pro",
        "gemini-1.5-pro-latest",
        "gemini-1.5-pro-001",
        "gemini-1.5-pro-exp-0801",
        "gemini-1.5-flash",
        "gemini-1.5-flash-latest",
        "gemini-1.5-flash-001",
        "gemini-pro",
        "gemini-pro-latest"
      ])
    );

    const maxAttemptsPerModel = 3;

    try {
      for (const modelId of modelsToTry) {
        for (let attempt = 1; attempt <= maxAttemptsPerModel; attempt += 1) {
          const result = await invokeGeminiModel(modelId, merged, apiKey);
          if (result.ok) {
            aiOutput = result.text;
            lastFailure = null;
            break;
          }

          lastFailure = result;

          if (result.status === 503 && attempt < maxAttemptsPerModel) {
            await wait(600 * attempt);
            continue;
          }

          if (result.status === 404) {
            break;
          }

          if (result.status >= 500 && attempt < maxAttemptsPerModel) {
            await wait(600 * attempt);
            continue;
          }

          break;
        }

        if (aiOutput) {
          break;
        }

        if (lastFailure?.status !== 404 && lastFailure?.status !== 503) {
          break;
        }
      }

      if (!aiOutput) {
        throw new Error(
          lastFailure?.message || "No response text returned by Gemini."
        );
      }
    } catch (error) {
      if (lastFailure?.status === 503) {
        aiOutput =
          "Gemini service is currently overloaded. Please try running the flow again in a moment.";
      } else {
        aiOutput = `Gemini call failed: ${error.message}`;
      }
    }

    const nextContext = {
      ...context,
      vars: {
        ...context.vars,
        aiOutput,
        lastOutput: aiOutput
      },
      logs: [
        ...(context.logs || []),
        "Gemini agent executed."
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

async function invokeGeminiModel(modelId, merged, apiKey) {
  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent` +
    `?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: merged
            }
          ]
        }
      ]
    })
  });

  if (!response.ok) {
    const errorBody = await safeJson(response);
    return {
      ok: false,
      status: response.status,
      message: `Gemini request failed with status ${response.status}${
        errorBody?.error?.message ? ` - ${errorBody.error.message}` : ""
      }`
    };
  }

  const data = await response.json();
  return {
    ok: true,
    text: data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "(No text returned)"
  };
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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

export default manifest;
