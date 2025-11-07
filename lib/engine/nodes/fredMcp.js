const manifest = {
  type: "fredMcp",
  label: "FRED MCP",
  async run(node, context = { vars: {}, logs: [] }) {
    const {
      seriesId = "DFF",
      customSeriesId = "",
      startDate = "",
      endDate = ""
    } = node?.data || {};

    const trimmedCustom = customSeriesId?.trim() || "";
    const trimmedStart = startDate?.trim() || "";
    const trimmedEnd = endDate?.trim() || "";
    const finalSeriesId =
      seriesId === "CUSTOM" ? trimmedCustom || "DFF" : seriesId || "DFF";

    const apiKey = process.env.FRED_API_KEY;
    if (!apiKey) {
      throw Object.assign(
        new Error("Server is missing FRED_API_KEY. Set it in your environment."),
        { status: 500 }
      );
    }

    let fetchedValue = null;
    let fetchedDate = null;
    let observations = [];
    let errorMessage = null;

    try {
      const params = new URLSearchParams({
        series_id: finalSeriesId,
        api_key: apiKey,
        file_type: "json"
      });

      if (trimmedStart) {
        params.set("observation_start", trimmedStart);
      }

      if (trimmedEnd) {
        params.set("observation_end", trimmedEnd);
      }

      const response = await fetch(
        `https://api.stlouisfed.org/fred/series/observations?${params.toString()}`
      );

      if (!response.ok) {
        const errorBody = await safeJson(response);
        throw new Error(
          `FRED API request failed with status ${response.status}${
            errorBody?.error_message ? ` - ${errorBody.error_message}` : ""
          }`
        );
      }

      const data = await response.json();

      if (data?.error_code) {
        throw new Error(data.error_message || "FRED API returned an error response.");
      }

      const rawObservations = Array.isArray(data?.observations)
        ? data.observations
        : [];

      observations = rawObservations.filter(
        (observation) => observation?.value != null && observation.value !== "."
      );

      if (observations.length === 0) {
        throw new Error(
          `No observations returned for series ${finalSeriesId} within the requested range.`
        );
      }

      const latestObservation = observations[observations.length - 1];

      fetchedValue = latestObservation?.value ?? null;
      fetchedDate = latestObservation?.date ?? null;
    } catch (error) {
      errorMessage = error.message;
      fetchedValue = null;
      fetchedDate = null;
      observations = [];
    }

    const summary = errorMessage
      ? `FRED fetch failed: ${errorMessage}`
      : `FRED fetched ${finalSeriesId} = ${fetchedValue}${
          fetchedDate ? ` on ${fetchedDate}` : ""
        }`;

    const nextContext = {
      ...context,
      vars: {
        ...context.vars,
        fredSeriesId: finalSeriesId,
        fredStartDate: trimmedStart || null,
        fredEndDate: trimmedEnd || null,
        fredValue: fetchedValue,
        fredValueDate: fetchedDate,
        fredError: errorMessage || null,
        fredObservations: observations,
        fredObservationsCount: observations.length
      },
      logs: [
        ...(context.logs || []),
        `Prepared FRED MCP request for series ${finalSeriesId}.`,
        summary
      ]
    };

  return {
    context: nextContext,
    result: {
      seriesId: finalSeriesId,
      value: fetchedValue,
      date: fetchedDate,
      error: errorMessage,
      summary,
      observationsCount: observations.length,
      recentValues: observations.slice(-5).map((observation) => ({
        date: observation.date,
        value: observation.value
      }))
    }
  };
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
