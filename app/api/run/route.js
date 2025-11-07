import { executeFlow } from "../../../lib/engine/execute.js";
import { formatErrorResponse } from "../../../lib/engine/utils.js";

export async function POST(req) {
  let payload = null;

  try {
    payload = await req.json();
  } catch {
    const { status, body } = formatErrorResponse(
      Object.assign(new Error("Request body must be valid JSON."), { status: 400 })
    );
    return Response.json(body, { status });
  }

  try {
    const { nodes, edges } = payload || {};
    const execution = await executeFlow(nodes, edges);
    return Response.json(execution, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return Response.json(body, { status });
  }
}
