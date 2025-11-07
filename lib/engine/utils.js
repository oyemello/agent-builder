// Utility helpers for validating and sorting flow graphs on the server.

export function getNodeMap(nodes = []) {
  const map = new Map();
  for (const node of nodes) {
    if (!node?.id) continue;
    if (map.has(node.id)) {
      throw Object.assign(new Error(`Duplicate node id detected: ${node.id}`), {
        status: 400
      });
    }
    map.set(node.id, node);
  }
  return map;
}

export function findStartNodeId(nodes = []) {
  const starts = nodes.filter((node) => node?.type === "start");
  if (starts.length !== 1) {
    throw Object.assign(new Error("Flow must contain exactly one Start node."), {
      status: 400
    });
  }
  return starts[0].id;
}

export function findEndNodeId(nodes = []) {
  const ends = nodes.filter((node) => node?.type === "end");
  if (ends.length !== 1) {
    throw Object.assign(new Error("Flow must contain exactly one End node."), {
      status: 400
    });
  }
  return ends[0].id;
}

export function topoSortFlow(nodes = [], edges = [], startId, endId) {
  if (!startId) {
    throw Object.assign(new Error("Missing start node id for topological sort."), {
      status: 400
    });
  }

  if (!endId) {
    throw Object.assign(new Error("Missing end node id for topological sort."), {
      status: 400
    });
  }

  const nodeMap = getNodeMap(nodes);

  if (!nodeMap.has(startId)) {
    throw Object.assign(new Error("Start node id does not exist in node list."), {
      status: 400
    });
  }

  if (!nodeMap.has(endId)) {
    throw Object.assign(new Error("End node id does not exist in node list."), {
      status: 400
    });
  }

  const adjacency = new Map();
  const reverseAdjacency = new Map();
  const indegree = new Map();

  for (const node of nodes) {
    adjacency.set(node.id, new Set());
    reverseAdjacency.set(node.id, new Set());
    indegree.set(node.id, 0);
  }

  for (const edge of edges) {
    if (!nodeMap.has(edge.source) || !nodeMap.has(edge.target)) {
      throw Object.assign(new Error("Edge references unknown node."), {
        status: 400
      });
    }
    if (edge.source === edge.target) {
      throw Object.assign(new Error("Self-referencing edges are not allowed."), {
        status: 400
      });
    }
    const targets = adjacency.get(edge.source);
    targets.add(edge.target);
    reverseAdjacency.get(edge.target).add(edge.source);
    indegree.set(edge.target, (indegree.get(edge.target) || 0) + 1);
  }

  if (indegree.get(startId) !== 0) {
    throw Object.assign(
      new Error("Start node must not have any incoming edges."),
      { status: 400 }
    );
  }

  if ((adjacency.get(endId) || new Set()).size > 0) {
    throw Object.assign(
      new Error("End node must not have outgoing edges."),
      { status: 400 }
    );
  }

  const reachable = new Set();
  const stack = [startId];

  while (stack.length) {
    const current = stack.pop();
    if (reachable.has(current)) continue;
    reachable.add(current);
    for (const neighbor of adjacency.get(current) || []) {
      stack.push(neighbor);
    }
  }

  if (reachable.size !== nodes.length) {
    const unreachable = nodes
      .filter((node) => !reachable.has(node.id))
      .map((node) => node.id)
      .join(", ");
    throw Object.assign(
      new Error(`All nodes must be reachable from Start. Unreachable: ${unreachable}`),
      { status: 400 }
    );
  }

  const canReachEnd = new Set();
  const endStack = [endId];

  while (endStack.length) {
    const current = endStack.pop();
    if (canReachEnd.has(current)) continue;
    canReachEnd.add(current);
    for (const predecessor of reverseAdjacency.get(current) || []) {
      endStack.push(predecessor);
    }
  }

  if (canReachEnd.size !== nodes.length) {
    const blocking = nodes
      .filter((node) => !canReachEnd.has(node.id))
      .map((node) => node.id)
      .join(", ");
    throw Object.assign(
      new Error(`All nodes must lead to End. Adjust edges for: ${blocking}`),
      { status: 400 }
    );
  }

  const queue = [];
  const ordered = [];

  queue.push(startId);

  for (const [nodeId, count] of indegree.entries()) {
    if (nodeId !== startId && count === 0) {
      queue.push(nodeId);
    }
  }

  while (queue.length) {
    const current = queue.shift();
    ordered.push(current);

    for (const neighbor of adjacency.get(current) || []) {
      indegree.set(neighbor, indegree.get(neighbor) - 1);
      if (indegree.get(neighbor) === 0) {
        queue.push(neighbor);
      }
    }
  }

  if (ordered.length !== nodes.length) {
    throw Object.assign(
      new Error("Cycle detected in flow graph. Ensure the flow is acyclic."),
      { status: 400 }
    );
  }

  if (ordered[ordered.length - 1] !== endId) {
    throw Object.assign(
      new Error("End node must be the final step in the execution order."),
      { status: 400 }
    );
  }

  return ordered;
}

export function formatErrorResponse(error) {
  const status = error?.status || 500;
  const message = error?.message || "Unexpected server error.";
  return { status, body: { ok: false, error: message } };
}
