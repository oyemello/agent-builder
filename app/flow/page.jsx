/*
How to run:
1) npm i
2) copy .env.example to .env and set GEMINI_API_KEY=...
3) npm run dev
4) open http://localhost:3000/flow
5) add Start -> User Input -> ChatGPT (or Gemini) -> Output -> End, connect in that order
   (Optionally insert MCP Connector or FRED MCP nodes along the path)
6) type text in User Input inspector, set ChatGPT or Gemini system prompts if desired
7) click "Run Flow"; see Output node's value update
*/

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useReactFlow } from "reactflow";
import chatgptLogo from "../../SVGS/64px-ChatGPT-Logo.svg.png";
import geminiLogo from "../../SVGS/64px-Google-gemini-icon.svg.png";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  addEdge,
  applyEdgeChanges,
  applyNodeChanges
} from "reactflow";
import { MCPNode } from "../../components/mcp/MCPNode.jsx";

import "reactflow/dist/style.css";

const FRED_SERIES_OPTIONS = [
  { value: "DFF", label: "Federal Funds Rate (DFF)" },
  { value: "CPIAUCSL", label: "CPI All Urban Consumers (CPIAUCSL)" },
  { value: "UNRATE", label: "Unemployment Rate (UNRATE)" },
  { value: "DGS10", label: "10-Year Treasury Rate (DGS10)" },
  { value: "GDPC1", label: "Real GDP (GDPC1)" },
  { value: "CUSTOM", label: "Custom (CUSTOM)" }
];

const NODE_MANIFESTS = {
  start: {
    label: "Start",
    data: {
      accentColor: "#14b8a6",
      backgroundColor: "#ecfeff",
      textColor: "#0f172a",
      hideTarget: true
    }
  },
  userInput: {
    label: "User Input",
    data: {
      userText: "",
      accentColor: "rgba(15, 23, 42, 0.35)",
      backgroundColor: "#ffffff",
      textColor: "#0f172a"
    }
  },
  gemini: {
    label: "Gemini",
    data: {
      systemPrompt: "You are a helpful assistant.",
      accentColor: "#7c3aed",
      backgroundColor: "#f3e8ff",
      textColor: "#4c1d95"
    }
  },
  chatGpt: {
    label: "ChatGPT",
    data: {
      systemPrompt: "You are a helpful assistant.",
      model: "gpt-4o-mini",
      accentColor: "#10a37f",
      backgroundColor: "#e6fff6",
      textColor: "#0f5132"
    }
  },
  httpsRequest: {
    label: "Node Name",
    data: {
      displayName: "",
      url: "https://",
      method: "GET",
      headers: "",
      query: "",
      body: "",
      returnResult: true,
      lastStatus: "",
      lastHeaders: "",
      lastDataPreview: "",
      lastError: "",
      accentColor: "#9333ea",
      backgroundColor: "#f5f3ff",
      textColor: "#2e1065"
    }
  },
  fredMcp: {
    label: "FRED MCP",
    data: {
      seriesId: "DFF",
      customSeriesId: "",
      startDate: "",
      endDate: "",
      latestValue: "",
      latestDate: "",
      latestError: "",
      observationsCount: 0,
      recentValuesPreview: "",
      accentColor: "#2563eb",
      backgroundColor: "#e6f0ff",
      textColor: "#1e3a8a"
    }
  },
  mcpConnector: {
    label: "MCP Connector",
    data: {
      accentColor: "#0ea5e9",
      backgroundColor: "#ecfeff",
      textColor: "#0f172a",
      connectionStatus: "disconnected",
      connectionMessage: "",
      serverUrl: "",
      transportType: "http-mcp",
      selectedTools: [],
      availableTools: [],
      timeoutMs: 60000,
      retryAttempts: 2,
      savedConfigId: null,
      unsavedChanges: false
    }
  },
  output: {
    label: "Output",
    data: {
      value: "",
      mcpSummary: "",
      accentColor: "rgba(15, 23, 42, 0.35)",
      backgroundColor: "#ffffff",
      textColor: "#0f172a"
    }
  },
  end: {
    label: "End",
    data: {
      accentColor: "#ef4444",
      backgroundColor: "#fee2e2",
      textColor: "#7f1d1d",
      hideSource: true
    }
  }
};

const INITIAL_NODES = [
  {
    id: "start-1",
    type: "start",
    position: { x: 0, y: 80 },
    data: {
      label: NODE_MANIFESTS.start.label,
      ...NODE_MANIFESTS.start.data
    }
  },
  {
    id: "user-1",
    type: "userInput",
    position: { x: 240, y: 80 },
    data: {
      label: NODE_MANIFESTS.userInput.label,
      ...NODE_MANIFESTS.userInput.data
    }
  },
  {
    id: "chatgpt-1",
    type: "chatGpt",
    position: { x: 520, y: 80 },
    data: {
      label: NODE_MANIFESTS.chatGpt.label,
      ...NODE_MANIFESTS.chatGpt.data
    }
  },
  {
    id: "output-1",
    type: "output",
    position: { x: 820, y: 80 },
    data: {
      label: NODE_MANIFESTS.output.label,
      ...NODE_MANIFESTS.output.data
    }
  },
  {
    id: "end-1",
    type: "end",
    position: { x: 1100, y: 80 },
    data: {
      label: NODE_MANIFESTS.end.label,
      ...NODE_MANIFESTS.end.data
    }
  }
];

const INITIAL_EDGES = [
  { id: "e1", source: "start-1", target: "user-1" },
  { id: "e2", source: "user-1", target: "chatgpt-1" },
  { id: "e3", source: "chatgpt-1", target: "output-1" },
  { id: "e4", source: "output-1", target: "end-1" }
];

function NodeCard({ data, selected }) {
  const label = data?.label ?? "Node";
  const accentColor =
    data?.accentColor ?? "rgba(15, 23, 42, 0.35)";
  const backgroundColor = data?.backgroundColor ?? "#ffffff";
  const textColor = data?.textColor ?? "#0f172a";
  const showTarget = !(data?.hideTarget ?? false);
  const showSource = !(data?.hideSource ?? false);
  const dimmed = !!data?._dimmed;

  return (
    <div
      style={{
        position: "relative",
        padding: "12px 16px",
        borderRadius: "10px",
        background: backgroundColor,
        border: `2px solid ${accentColor}`,
        minWidth: "160px",
        textAlign: "center",
        fontWeight: 600,
        color: textColor,
        boxShadow: selected
          ? `0 0 0 3px ${hexToRgba(accentColor, 0.35)}`
          : "0 8px 16px rgba(15, 23, 42, 0.08)",
        outline: "none",
        opacity: dimmed ? 0.4 : 1,
        filter: dimmed ? "grayscale(0.8)" : "none"
      }}
    >
      {showTarget ? (
        <Handle
          type="target"
          position={Position.Left}
          style={{
            width: 12,
            height: 12,
            background: accentColor,
            border: "none"
          }}
        />
      ) : null}
      <div>{label}</div>
      {showSource ? (
        <Handle
          type="source"
          position={Position.Right}
          style={{
            width: 12,
            height: 12,
            background: accentColor,
            border: "none"
          }}
        />
      ) : null}
    </div>
  );
}

function ChatGptNode(props) {
  const { data } = props || {};
  const logo = typeof chatgptLogo === "string" ? chatgptLogo : chatgptLogo?.src;
  return (
    <NodeCard
      {...props}
      data={{
        ...data,
        label: (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            {logo ? <img src={logo} alt="ChatGPT" width={16} height={16} /> : null}
            {data?.label ?? "ChatGPT"}
          </span>
        )
      }}
    />
  );
}

function GeminiNode(props) {
  const { data } = props || {};
  const logo = typeof geminiLogo === "string" ? geminiLogo : geminiLogo?.src;
  return (
    <NodeCard
      {...props}
      data={{
        ...data,
        label: (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            {logo ? <img src={logo} alt="Gemini" width={16} height={16} /> : null}
            {data?.label ?? "Gemini"}
          </span>
        )
      }}
    />
  );
}

function UserInputNode({ id, data, selected }) {
  const rf = useReactFlow();
  const accentColor = data?.accentColor ?? "rgba(15, 23, 42, 0.35)";
  const backgroundColor = data?.backgroundColor ?? "#ffffff";
  const textColor = data?.textColor ?? "#0f172a";
  const showTarget = !(data?.hideTarget ?? false);
  const showSource = !(data?.hideSource ?? false);
  const dimmed = !!data?._dimmed;

  const onChange = (value) => {
    rf.setNodes((nds) =>
      nds.map((n) => (n.id === id ? { ...n, data: { ...n.data, userText: value } } : n))
    );
  };

  return (
    <div
      style={{
        position: "relative",
        padding: "12px 16px",
        borderRadius: "10px",
        background: backgroundColor,
        border: `2px solid ${accentColor}`,
        minWidth: "220px",
        textAlign: "left",
        fontWeight: 600,
        color: textColor,
        boxShadow: selected
          ? `0 0 0 3px ${hexToRgba(accentColor, 0.35)}`
          : "0 8px 16px rgba(15, 23, 42, 0.08)",
        outline: "none",
        opacity: dimmed ? 0.4 : 1,
        filter: dimmed ? "grayscale(0.8)" : "none"
      }}
    >
      {showTarget ? (
        <Handle
          type="target"
          position={Position.Left}
          style={{ width: 12, height: 12, background: accentColor, border: "none" }}
        />
      ) : null}
      <div style={{ marginBottom: 8 }}>{data?.label ?? "User Input"}</div>
      <textarea
        value={data?.userText ?? ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Type your prompt here..."
        style={{
          width: "100%",
          minHeight: 80,
          resize: "vertical",
          padding: 8,
          borderRadius: 6,
          border: "1px solid rgba(100,116,139,0.3)",
          fontWeight: 400,
          color: "#0f172a",
          background: "#ffffff"
        }}
      />
      {showSource ? (
        <Handle
          type="source"
          position={Position.Right}
          style={{ width: 12, height: 12, background: accentColor, border: "none" }}
        />
      ) : null}
    </div>
  );
}

function OutputNode({ data, selected }) {
  const accentColor = data?.accentColor ?? "rgba(15, 23, 42, 0.35)";
  const backgroundColor = data?.backgroundColor ?? "#ffffff";
  const textColor = data?.textColor ?? "#0f172a";
  const showTarget = !(data?.hideTarget ?? false);
  const showSource = !(data?.hideSource ?? false);
  const dimmed = !!data?._dimmed;

  return (
    <div
      style={{
        position: "relative",
        padding: "12px 16px",
        borderRadius: "10px",
        background: backgroundColor,
        border: `2px solid ${accentColor}`,
        minWidth: "260px",
        textAlign: "left",
        fontWeight: 600,
        color: textColor,
        boxShadow: selected
          ? `0 0 0 3px ${hexToRgba(accentColor, 0.35)}`
          : "0 8px 16px rgba(15, 23, 42, 0.08)",
        outline: "none",
        opacity: dimmed ? 0.4 : 1,
        filter: dimmed ? "grayscale(0.8)" : "none"
      }}
    >
      {showTarget ? (
        <Handle
          type="target"
          position={Position.Left}
          style={{ width: 12, height: 12, background: accentColor, border: "none" }}
        />
      ) : null}
      <div style={{ marginBottom: 8 }}>{data?.label ?? "Output"}</div>
      <div
        style={{
          width: "100%",
          padding: 8,
          borderRadius: 6,
          border: "1px solid rgba(100,116,139,0.3)",
          fontWeight: 400,
          color: "#0f172a",
          background: "#f8fafc",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          maxHeight: 320,
          overflowY: "auto"
        }}
      >
        {data?.value ?? ""}
      </div>
      {showSource ? (
        <Handle
          type="source"
          position={Position.Right}
          style={{ width: 12, height: 12, background: accentColor, border: "none" }}
        />
      ) : null}
    </div>
  );
}

function hexToRgba(color, alpha = 1) {
  if (!color) return `rgba(15, 23, 42, ${alpha})`;
  if (color.startsWith("rgba") || color.startsWith("rgb")) {
    const parts = color
      .replace(/^rgba?\(/, "")
      .replace(/\)$/, "")
      .split(",")
      .map((part) => part.trim());
    const [r = "15", g = "23", b = "42"] = parts;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (color.startsWith("#")) {
    let hex = color.slice(1);
    if (hex.length === 3) {
      hex = hex
        .split("")
        .map((char) => char + char)
        .join("");
    }
    const bigint = parseInt(hex, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgba(15, 23, 42, ${alpha})`;
}

const NODE_TYPES = {
  start: NodeCard,
  userInput: UserInputNode,
  gemini: GeminiNode,
  chatGpt: ChatGptNode,
  httpsRequest: NodeCard,
  fredMcp: NodeCard,
  mcpConnector: MCPNode,
  output: OutputNode,
  end: NodeCard
};

function createNode(type, position = { x: 120, y: 120 }) {
  const manifest = NODE_MANIFESTS[type];
  if (!manifest) {
    throw new Error(`Unknown node type: ${type}`);
  }
  const id = `${type}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    id,
    type,
    position,
    data: {
      label: manifest.label,
      ...manifest.data
    }
  };
}

export default function FlowBuilderPage() {
  const [nodes, setNodes] = useState(INITIAL_NODES);
  const [edges, setEdges] = useState(INITIAL_EDGES);
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [toast, setToast] = useState(null);
  const [isNodesDrawerOpen, setNodesDrawerOpen] = useState(false);
  const [workflowActive, setWorkflowActive] = useState(false);

  const selectedNode = useMemo(
    () => nodes.find((node) => node.id === selectedNodeId) || null,
    [nodes, selectedNodeId]
  );

  const showInspector = !!(
    selectedNode && !["userInput", "output", "start", "end"].includes(selectedNode.type)
  );

  const renderNodes = useMemo(
    () =>
      nodes.map((n) => ({
        ...n,
        data: { ...n.data, _dimmed: workflowActive && n.type !== "output" }
      })),
    [nodes, workflowActive]
  );

  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(timeout);
  }, [toast]);

  const onNodesChange = useCallback(
    (changes) =>
      setNodes((nds) => {
        const protectedTypes = new Set(["start", "output", "end"]);
        const filtered = changes.filter((change) => {
          if (change.type !== "remove") return true;
          const node = nds.find((n) => n.id === change.id);
          if (!node) return true;
          return !protectedTypes.has(node.type);
        });
        return applyNodeChanges(filtered, nds);
      }),
    []
  );

  const onEdgesChange = useCallback(
    (changes) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  const onConnect = useCallback(
    (connection) =>
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            id: `edge-${Math.random().toString(36).slice(2, 10)}`
          },
          eds
        )
      ),
    []
  );

  const handleNodeClick = useCallback((_, node) => {
    setSelectedNodeId(node?.id ?? null);
  }, []);

  const handleSelectionChange = useCallback((params) => {
    if (params?.nodes?.length) {
      setSelectedNodeId(params.nodes[0].id);
    } else {
      setSelectedNodeId(null);
    }
  }, []);

  const clearSelection = useCallback(() => setSelectedNodeId(null), []);

  const handleInspectorChange = useCallback((field, value) => {
    setNodes((current) =>
      current.map((node) => {
        if (node.id !== selectedNodeId) return node;
        const nextData = {
          ...node.data,
          [field]: value
        };
        if (field === "displayName") {
          const trimmed = typeof value === "string" ? value.trim() : "";
          const defaultLabel =
            NODE_MANIFESTS[node.type]?.label ?? node.data.label ?? "Node";
          nextData.label = trimmed || defaultLabel;
        }
        return {
          ...node,
          data: nextData
        };
      })
    );
  }, [selectedNodeId]);

  // Open/close inspector offcanvas when selection changes
  useEffect(() => {
    if (typeof window === "undefined") return;
    const el = document.getElementById("inspectorOffcanvas");
    if (!el || !window.bootstrap || !window.bootstrap.Offcanvas) return;
    const instance = window.bootstrap.Offcanvas.getOrCreateInstance(el, { backdrop: true });
    if (showInspector) instance.show();
    else instance.hide();
  }, [showInspector, selectedNodeId]);

  const handleAddNode = useCallback((type) => {
    try {
      const newNode = createNode(type, {
        x: 120,
        y: 200 + Math.random() * 120
      });
      setNodes((current) => [...current, newNode]);
      setSelectedNodeId(newNode.id);
    } catch (error) {
      setToast({ type: "error", message: error.message });
    }
  }, []);

  const runFlow = useCallback(async () => {
    setIsRunning(true);
    try {
      const response = await fetch("/api/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ nodes, edges })
      });

      const payload = await response.json();

      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error || "Flow execution failed.");
      }

      const resultsByNodeId = payload.resultsByNodeId || {};
      const executionVars = payload.context?.vars || {};
      const mcpSummary = executionVars.fredSeriesId
        ? executionVars.fredError
          ? `FRED MCP (${executionVars.fredSeriesId}) failed: ${executionVars.fredError}`
          : `FRED MCP (${executionVars.fredSeriesId}) fetched ${
              executionVars.fredValue ?? "n/a"
            }${executionVars.fredValueDate ? ` on ${executionVars.fredValueDate}` : ""}`
        : "FRED MCP not used in this run.";

      setNodes((current) =>
        current.map((node) => {
          const result = resultsByNodeId[node.id];
          if (!result) return node;

          if (node.type === "output") {
            return {
              ...node,
              data: {
                ...node.data,
                value: result.output ?? "",
                mcpSummary,
                hideSource: false
              }
            };
          }

          if (node.type === "fredMcp") {
            return {
              ...node,
              data: {
                ...node.data,
                latestValue: result.value ?? "",
                latestDate: result.date ?? "",
                latestError: result.error ?? "",
                observationsCount: result.observationsCount ?? 0,
                recentValuesPreview: Array.isArray(result.recentValues)
                  ? result.recentValues
                      .map((entry) => `${entry.date}: ${entry.value}`)
                      .join("\n")
                  : ""
              }
            };
          }

          if (node.type === "mcpConnector") {
            return {
              ...node,
              data: {
                ...node.data,
                lastOutputs: result.outputs || [],
                lastErrors: result.errors || [],
                connectionStatus: result.errors?.length ? "error" : "connected",
                connectionMessage: result.errors?.length
                  ? `Tool failures: ${result.errors.length}`
                  : "Tool execution succeeded.",
                unsavedChanges: node.data.unsavedChanges,
                runtimeCredentials: {
                  apiKey: null,
                  token: null
                }
              }
            };
          }

          if (node.type === "httpsRequest") {
            return {
              ...node,
              data: {
                ...node.data,
                lastStatus: result.status ?? "",
                lastHeaders: formatMaybeJson(result.headers) ?? "",
                lastDataPreview: formatMaybeJson(result.data) ?? "",
                lastError: result.error ?? ""
              }
            };
          }

          return node;
        })
      );

      setToast({ type: "success", message: "Flow ran successfully." });
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setIsRunning(false);
    }
  }, [edges, nodes]);

  return (
    <>
    <div className="app-shell">
      <div className="canvas-wrapper">
        <nav className="navbar navbar-light bg-white border-bottom px-3">
          <div className="d-flex align-items-center gap-3">
            <span className="navbar-brand mb-0 h5">Agent Builder</span>
            <div className="d-flex align-items-center gap-2">
              <span className="text-muted small">Workflow Status</span>
              <div className="form-check form-switch m-0">
                <input
                  className="form-check-input"
                  type="checkbox"
                  role="switch"
                  checked={workflowActive}
                  onChange={(e) => setWorkflowActive(e.target.checked)}
                />
              </div>
            </div>
          </div>
          <div className="d-flex align-items-center gap-2">
            <button
              className="btn btn-outline-secondary"
              type="button"
              data-bs-toggle="offcanvas"
              data-bs-target="#nodesOffcanvas"
            >
              View Nodes
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => handleAddNode("httpsRequest")}
              title="Create a Custom Node"
              type="button"
            >
              Create Custom Node
            </button>
            <button className="btn btn-primary" onClick={runFlow} disabled={!workflowActive || isRunning}>
              {isRunning ? "Running..." : "Run Flow"}
            </button>
          </div>
        </nav>

        <div className="canvas-area">
          <div className="reactflow-wrapper">
            <ReactFlow
              nodes={renderNodes}
              edges={edges}
              defaultEdgeOptions={{ style: { strokeWidth: 3 } }}
              nodeTypes={NODE_TYPES}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={handleNodeClick}
              onSelectionChange={handleSelectionChange}
              onPaneClick={clearSelection}
              fitView
              fitViewOptions={{ padding: 0.5 }}
            >
              <MiniMap />
              <Controls />
              <Background gap={18} size={1} />
            </ReactFlow>
          </div>
          {toast ? (
            <div className="toast" role="status">
              {toast.message}
            </div>
          ) : null}
        </div>
      </div>

      {/* Inspector drawer moved to Bootstrap offcanvas, see below */}
    </div>

    <div
      className="offcanvas offcanvas-bottom"
      tabIndex="-1"
      id="nodesOffcanvas"
      aria-labelledby="nodesOffcanvasLabel"
    >
      <div className="offcanvas-header">
        <h6 className="offcanvas-title" id="nodesOffcanvasLabel">Available Nodes</h6>
        <button type="button" className="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button>
      </div>
      <div className="offcanvas-body">
        <div className="row g-2">
          {(["userInput", "chatGpt", "gemini", "fredMcp", "mcpConnector"]).map((type) => {
            const label = NODE_MANIFESTS[type]?.label || type;
            const desc = NODE_DESCRIPTIONS[type] || "";
            const iconSrc = type === "chatGpt"
              ? (typeof chatgptLogo === "string" ? chatgptLogo : chatgptLogo?.src)
              : type === "gemini"
              ? (typeof geminiLogo === "string" ? geminiLogo : geminiLogo?.src)
              : null;
            return (
              <div key={type} className="col-12 col-sm-6 col-md-4">
                <button
                  type="button"
                  className="w-100 btn btn-light border text-start"
                  data-bs-dismiss="offcanvas"
                  onClick={() => handleAddNode(type)}
                >
                  <div className="fw-semibold d-flex align-items-center gap-2">
                    {iconSrc ? <img src={iconSrc} width={16} height={16} alt="icon" /> : null}
                    {label}
                  </div>
                  <div className="text-secondary small">{desc}</div>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>

    <div
      className="offcanvas offcanvas-end"
      tabIndex="-1"
      id="inspectorOffcanvas"
      aria-labelledby="inspectorOffcanvasLabel"
    >
      <div className="offcanvas-header">
        <h6 className="offcanvas-title" id="inspectorOffcanvasLabel">
          Inspector {selectedNode ? `- ${selectedNode.data.label}` : ""}
        </h6>
        <button
          type="button"
          className="btn-close"
          data-bs-dismiss="offcanvas"
          aria-label="Close"
          onClick={() => setSelectedNodeId(null)}
        ></button>
      </div>
      <div className="offcanvas-body">
        {showInspector ? (
          <InspectorForm node={selectedNode} onChange={handleInspectorChange} />
        ) : (
          <p className="text-muted small m-0">Select a node to edit its properties.</p>
        )}
      </div>
    </div>
  </>
  );
}

function InspectorForm({ node, onChange }) {
  if (node.type === "userInput") {
    return (
      <>
        <label htmlFor="user-text" className="form-label">User Text</label>
        <textarea
          className="form-control"
          id="user-text"
          value={node.data.userText ?? ""}
          onChange={(event) => onChange("userText", event.target.value)}
        />
      </>
    );
  }

  if (node.type === "gemini") {
    return (
      <>
        <label htmlFor="gemini-system-prompt" className="form-label">System Prompt</label>
        <textarea
          className="form-control"
          id="gemini-system-prompt"
          value={node.data.systemPrompt ?? ""}
          onChange={(event) => onChange("systemPrompt", event.target.value)}
        />
      </>
    );
  }

  if (node.type === "chatGpt") {
    return (
      <>
        <label htmlFor="chatgpt-system-prompt" className="form-label">System Prompt</label>
        <textarea
          className="form-control"
          id="chatgpt-system-prompt"
          value={node.data.systemPrompt ?? ""}
          onChange={(event) => onChange("systemPrompt", event.target.value)}
        />
        <label htmlFor="chatgpt-model" className="form-label">Model</label>
        <input
          className="form-control"
          id="chatgpt-model"
          type="text"
          placeholder="e.g. gpt-4o, gpt-4o-mini, gpt-3.5-turbo"
          value={node.data.model ?? ""}
          onChange={(event) => onChange("model", event.target.value)}
        />
      </>
    );
  }

  if (node.type === "fredMcp") {
    const seriesId = node.data.seriesId ?? "DFF";
    const isCustom = seriesId === "CUSTOM";
    return (
      <>
        <label htmlFor="fred-series" className="form-label">FRED Series</label>
        <select
          className="form-select"
          id="fred-series"
          value={seriesId}
          onChange={(event) => {
            const nextValue = event.target.value;
            onChange("seriesId", nextValue);
            if (nextValue !== "CUSTOM") {
              onChange("customSeriesId", "");
            }
          }}
        >
          {FRED_SERIES_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {isCustom ? (
          <>
            <label htmlFor="fred-custom-series" className="form-label">Enter custom series ID</label>
            <input
              className="form-control"
              id="fred-custom-series"
              type="text"
              placeholder="e.g. GDP"
              value={node.data.customSeriesId ?? ""}
              onChange={(event) => onChange("customSeriesId", event.target.value)}
            />
          </>
        ) : null}
        <label htmlFor="fred-start-date" className="form-label">Start date (optional)</label>
        <input
          className="form-control"
          id="fred-start-date"
          type="date"
          value={node.data.startDate ?? ""}
          onChange={(event) => onChange("startDate", event.target.value)}
        />
        <label htmlFor="fred-end-date" className="form-label">End date (optional)</label>
        <input
          className="form-control"
          id="fred-end-date"
          type="date"
          value={node.data.endDate ?? ""}
          onChange={(event) => onChange("endDate", event.target.value)}
        />
        <label htmlFor="fred-latest-value" className="form-label">Latest value</label>
        <input
          className="form-control"
          id="fred-latest-value"
          type="text"
          value={node.data.latestValue ?? ""}
          readOnly
        />
        <label htmlFor="fred-latest-date" className="form-label">Latest value date</label>
        <input
          className="form-control"
          id="fred-latest-date"
          type="text"
          value={node.data.latestDate ?? ""}
          readOnly
        />
        <label htmlFor="fred-observations-count" className="form-label">Observations fetched</label>
        <input
          className="form-control"
          id="fred-observations-count"
          type="text"
          value={node.data.observationsCount ?? 0}
          readOnly
        />
        {node.data.recentValuesPreview ? (
          <>
            <label htmlFor="fred-recent-preview" className="form-label">Recent values</label>
            <textarea
              className="form-control"
              id="fred-recent-preview"
              value={node.data.recentValuesPreview}
              readOnly
              style={{ minHeight: "100px" }}
            />
          </>
        ) : null}
        {node.data.latestError ? (
          <>
            <label htmlFor="fred-latest-error" className="form-label">Last error</label>
            <textarea
              className="form-control"
              id="fred-latest-error"
              value={node.data.latestError}
              readOnly
              style={{ minHeight: "80px" }}
            />
          </>
        ) : null}
      </>
    );
  }

  if (node.type === "mcpConnector") {
    return (
      <>
        <p style={{ fontSize: "12px", color: "#475569" }}>
          Configure this MCP node directly on the canvas. The summary below is
          read-only.
        </p>
        <label htmlFor="mcp-server-url">Server URL</label>
        <input
          id="mcp-server-url"
          type="text"
          value={node.data.serverUrl ?? ""}
          readOnly
        />
        <label htmlFor="mcp-transport">Transport</label>
        <input
          id="mcp-transport"
          type="text"
          value={node.data.transportType ?? "http"}
          readOnly
        />
        <label htmlFor="mcp-tools">Selected tools</label>
        <textarea
          id="mcp-tools"
          value={
            (node.data.selectedTools || []).length
              ? node.data.selectedTools.join("\n")
              : "None selected."
          }
          readOnly
          style={{ minHeight: "80px" }}
        />
        <label htmlFor="mcp-status">Connection status</label>
        <input
          id="mcp-status"
          type="text"
          value={node.data.connectionStatus ?? "disconnected"}
          readOnly
        />
        <label htmlFor="mcp-last-outputs">Last outputs</label>
        <textarea
          id="mcp-last-outputs"
          value={
            Array.isArray(node.data.lastOutputs) && node.data.lastOutputs.length
              ? node.data.lastOutputs
                  .map(
                    (entry) =>
                      `${entry.tool}:\n${formatMaybeJson(entry.response)}`
                  )
                  .join("\n\n")
              : "No outputs yet."
          }
          readOnly
          style={{ minHeight: "120px" }}
        />
        {Array.isArray(node.data.lastErrors) && node.data.lastErrors.length ? (
          <>
            <label htmlFor="mcp-last-errors">Last errors</label>
            <textarea
              id="mcp-last-errors"
              value={node.data.lastErrors
                .map((entry) => `${entry.tool}: ${entry.message}`)
                .join("\n")}
              readOnly
              style={{ minHeight: "80px" }}
            />
          </>
        ) : null}
      </>
    );
  }

  if (node.type === "output") {
    return <p>No editable properties.</p>;
  }

  if (node.type === "httpsRequest") {
    return (
      <>
        <label htmlFor="https-display-name" className="form-label">Display Name (optional)</label>
        <input
          className="form-control"
          id="https-display-name"
          type="text"
          placeholder="Overrides label shown on canvas"
          value={node.data.displayName ?? ""}
          onChange={(event) => onChange("displayName", event.target.value)}
        />
        <label htmlFor="https-url" className="form-label">URL</label>
        <input
          className="form-control"
          id="https-url"
          type="text"
          placeholder="https://api.example.com/resource"
          value={node.data.url ?? ""}
          onChange={(event) => onChange("url", event.target.value)}
        />
        <label htmlFor="https-method" className="form-label">Method</label>
        <select
          className="form-select"
          id="https-method"
          value={node.data.method ?? "GET"}
          onChange={(event) => onChange("method", event.target.value)}
        >
          {["GET", "POST", "PUT", "PATCH", "DELETE"].map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <label htmlFor="https-headers" className="form-label">Headers (JSON)</label>
        <textarea
          className="form-control"
          id="https-headers"
          placeholder='{"Authorization": "Bearer ..."}'
          value={node.data.headers ?? ""}
          onChange={(event) => onChange("headers", event.target.value)}
        />
        <label htmlFor="https-query" className="form-label">Query (JSON)</label>
        <textarea
          className="form-control"
          id="https-query"
          placeholder='{"page": 1}'
          value={node.data.query ?? ""}
          onChange={(event) => onChange("query", event.target.value)}
        />
        <label htmlFor="https-body" className="form-label">Body (JSON)</label>
        <textarea
          className="form-control"
          id="https-body"
          placeholder='{"key": "value"}'
          value={node.data.body ?? ""}
          onChange={(event) => onChange("body", event.target.value)}
        />
        {/* Return result is now always on by default and not configurable in UI */}
        <label htmlFor="https-last-status" className="form-label">Last response status</label>
        <input
          className="form-control"
          id="https-last-status"
          type="text"
          value={node.data.lastStatus ?? ""}
          readOnly
        />
        <label htmlFor="https-last-headers" className="form-label">Last response headers</label>
        <textarea
          className="form-control"
          id="https-last-headers"
          value={node.data.lastHeaders ?? ""}
          readOnly
          style={{ minHeight: "80px" }}
        />
        <label htmlFor="https-last-data" className="form-label">Last response data</label>
        <textarea
          className="form-control"
          id="https-last-data"
          value={node.data.lastDataPreview ?? ""}
          readOnly
          style={{ minHeight: "120px" }}
        />
        {node.data.lastError ? (
          <>
            <label htmlFor="https-last-error" className="form-label">Last error</label>
            <textarea
              className="form-control"
              id="https-last-error"
              value={node.data.lastError}
              readOnly
              style={{ minHeight: "80px" }}
            />
          </>
        ) : null}
      </>
    );
  }

  return <p>No editable properties.</p>;
}

function formatMaybeJson(value) {
  if (typeof value === "string") {
    return value;
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

const NODE_DESCRIPTIONS = {
  start: "Flow entry point.",
  userInput: "Accepts user text input directly on the node.",
  gemini: "Generates AI text with Google Gemini.",
  chatGpt: "Generates AI text with OpenAI ChatGPT.",
  httpsRequest: "Makes an HTTPS API request and parses the response.",
  fredMcp: "Fetches data from the FRED economic API.",
  mcpConnector: "This is only for reference, currently under development.",
  output: "Displays the final output text.",
  end: "Flow termination point."
};

function NodesDrawer({ onClose, onAdd }) {
  const items = [
    "start",
    "userInput",
    "chatGpt",
    "gemini",
    "fredMcp",
    "mcpConnector",
    "output",
    "end"
  ];
  return (
    <div className="nodes-drawer">
      <div className="nodes-drawer-header">
        <strong>Available Nodes</strong>
        <button onClick={onClose}>Close</button>
      </div>
      <div className="nodes-drawer-content">
        {items.map((type) => {
          const label = NODE_MANIFESTS[type]?.label || type;
          const desc = NODE_DESCRIPTIONS[type] || "";
          const iconSrc =
            type === "chatGpt"
              ? (typeof chatgptLogo === "string" ? chatgptLogo : chatgptLogo?.src)
              : type === "gemini"
              ? (typeof geminiLogo === "string" ? geminiLogo : geminiLogo?.src)
              : null;
          return (
            <div key={type} className="node-item" onClick={() => onAdd(type)}>
              <div className="node-item-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {iconSrc ? <img src={iconSrc} width={16} height={16} alt="icon" /> : null}
                {label}
              </div>
              <div className="node-item-desc">{desc}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
