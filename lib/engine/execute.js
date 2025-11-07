import startNode from "./nodes/start.js";
import userInputNode from "./nodes/userInput.js";
import geminiNode from "./nodes/gemini.js";
import chatGptNode from "./nodes/chatGpt.js";
import outputNode from "./nodes/output.js";
import endNode from "./nodes/end.js";
import fredMcpNode from "./nodes/fredMcp.js";
import mcpConnectorNode from "./nodes/mcpConnector.js";
import httpsRequestNode from "./nodes/httpsRequest.js";
import {
  findEndNodeId,
  findStartNodeId,
  getNodeMap,
  topoSortFlow
} from "./utils.js";

const NODE_REGISTRY = {
  start: startNode,
  userInput: userInputNode,
  gemini: geminiNode,
  chatGpt: chatGptNode,
  output: outputNode,
  end: endNode,
  fredMcp: fredMcpNode,
  mcpConnector: mcpConnectorNode,
  httpsRequest: httpsRequestNode
};

export async function executeFlow(nodes = [], edges = []) {
  if (!Array.isArray(nodes) || !Array.isArray(edges)) {
    throw Object.assign(new Error("Invalid payload. Expected nodes and edges arrays."), {
      status: 400
    });
  }

  const nodeMap = getNodeMap(nodes);
  const startId = findStartNodeId(nodes);
  const endId = findEndNodeId(nodes);
  const orderedNodeIds = topoSortFlow(nodes, edges, startId, endId);

  if (orderedNodeIds[orderedNodeIds.length - 1] !== endId) {
    throw Object.assign(new Error("Flow must terminate at the End node."), {
      status: 400
    });
  }

  let context = {
    vars: {},
    logs: []
  };
  const resultsByNodeId = {};

  for (const nodeId of orderedNodeIds) {
    const node = nodeMap.get(nodeId);
    const manifest = NODE_REGISTRY[node.type];

    if (!manifest?.run) {
      throw Object.assign(new Error(`Unsupported node type: ${node.type}`), {
        status: 400
      });
    }

    const runResult = await manifest.run(node, context);

    if (runResult?.context && typeof runResult.context === "object") {
      context = runResult.context;
    }

    if (runResult?.result && typeof runResult.result === "object") {
      resultsByNodeId[nodeId] = runResult.result;
    }
  }

  return {
    ok: true,
    orderedNodeIds,
    resultsByNodeId,
    context
  };
}
