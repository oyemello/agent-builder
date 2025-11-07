"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Handle, Position } from "reactflow";
import { useReactFlow } from "reactflow";
import { useMcpConfigLibrary } from "./useMcpConfigLibrary.js";
import {
  encryptCredentials,
  decryptCredentials
} from "../../lib/mcp/storage.js";

const STATUS_COLORS = {
  disconnected: "#cbd5f5",
  connecting: "#fbbf24",
  connected: "#34d399",
  error: "#f97316"
};

const TRANSPORT_OPTIONS = [
  { value: "http-mcp", label: "HTTP (MCP JSON)" },
  { value: "http", label: "HTTP (raw POST)" },
  { value: "sse", label: "Server-Sent Events" },
  { value: "stdio", label: "STDIO" }
];

const CONNECTION_STATUSES = ["disconnected", "connecting", "connected", "error"];

function getStatusColor(status = "disconnected") {
  return STATUS_COLORS[status] || STATUS_COLORS.disconnected;
}

export function MCPNode({ id, data, selected }) {
  const { setNodes } = useReactFlow();
  const library = useMcpConfigLibrary();

  const {
    label = "MCP Connector",
    accentColor = "#0ea5e9",
    backgroundColor = "#ecfeff",
    textColor = "#0f172a",
    hideTarget = false,
    hideSource = false,
    connectionStatus = "disconnected",
    connectionMessage = "",
    serverUrl = "",
    transportType = "http-mcp",
    selectedTools = [],
    availableTools = [],
    timeoutMs = 60000,
    retryAttempts = 2,
    savedConfigId = null,
    unsavedChanges = false
  } = data || {};

  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [passphrase, setPassphrase] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [token, setToken] = useState("");
  const [isTesting, setIsTesting] = useState(false);

  const unsavedIndicator = unsavedChanges ? "*" : "";

  const updateNodeData = useCallback(
    (partial) => {
      setNodes((nodes) =>
        nodes.map((node) => {
          if (node.id !== id) return node;
          return {
            ...node,
            data: {
              ...node.data,
              ...partial
            }
          };
        })
      );
    },
    [id, setNodes]
  );

  const togglePanel = useCallback(() => {
    setIsPanelOpen((open) => !open);
  }, []);

  const handleFieldChange = useCallback(
    (field, value) => {
      updateNodeData({
        [field]: value,
        unsavedChanges: true
      });
    },
    [updateNodeData]
  );

  const handleToolToggle = useCallback(
    (toolName) => {
      const existing = new Set(selectedTools);
      if (existing.has(toolName)) {
        existing.delete(toolName);
      } else {
        existing.add(toolName);
      }
      updateNodeData({
        selectedTools: Array.from(existing),
        unsavedChanges: true
      });
    },
    [selectedTools, updateNodeData]
  );

  const statusColor = getStatusColor(connectionStatus);

  const handleTestConnection = useCallback(async () => {
    if (!serverUrl) {
      updateNodeData({
        connectionStatus: "error",
        connectionMessage: "Server URL is required for connection testing."
      });
      return;
    }

    setIsTesting(true);
    updateNodeData({
      connectionStatus: "connecting",
      connectionMessage: "Testing connection..."
    });

    try {
      const response = await fetch("/api/mcp/test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          serverUrl,
          transportType,
          timeoutMs,
          retryAttempts,
          credentials: {
            apiKey,
            token
          }
        })
      });

      const payload = await response.json();

      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error || "Connection test failed.");
      }

      updateNodeData({
        connectionStatus: "connected",
        connectionMessage: payload.message || "Connection successful.",
        availableTools: payload.tools || [],
        unsavedChanges: true
      });
    } catch (error) {
      updateNodeData({
        connectionStatus: "error",
        connectionMessage: error.message || "Connection test failed."
      });
    } finally {
      setIsTesting(false);
    }
  }, [
    apiKey,
    serverUrl,
    timeoutMs,
    retryAttempts,
    token,
    transportType,
    updateNodeData
  ]);

  const handleSaveConfig = useCallback(
    async (name, description = "", metadata = {}) => {
      if (!name) {
        updateNodeData({
          connectionStatus: "error",
          connectionMessage: "Configuration name is required to save."
        });
        return;
      }
      if (!passphrase) {
        updateNodeData({
          connectionStatus: "error",
          connectionMessage: "Passphrase required to encrypt credentials."
        });
        return;
      }

      const encryptedCredentials = await encryptCredentials(
        { apiKey, token },
        passphrase
      );

      const payload = {
        id: savedConfigId || generateId(),
        name,
        description,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        config: {
          serverUrl,
          transportType,
          credentials: encryptedCredentials,
          selectedTools,
          timeoutMs,
          retryAttempts
        },
        metadata
      };

      library.handleSave(payload);
      updateNodeData({
        savedConfigId: payload.id,
        unsavedChanges: false,
        connectionStatus: "connected",
        connectionMessage: `Saved configuration “${name}”.`
      });
    },
    [
      apiKey,
      library,
      passphrase,
      retryAttempts,
      savedConfigId,
      selectedTools,
      serverUrl,
      timeoutMs,
      token,
      transportType,
      updateNodeData
    ]
  );

  const handleLoadConfig = useCallback(
    async (configId) => {
      if (!configId) return;
      const record = library.loadConfig(configId);
      if (!record) {
        updateNodeData({
          connectionStatus: "error",
          connectionMessage: "Configuration not found.",
          savedConfigId: null
        });
        return;
      }

      if (!passphrase) {
        updateNodeData({
          connectionStatus: "error",
          connectionMessage:
            "Enter passphrase to decrypt credentials before loading."
        });
        return;
      }

      try {
        const decrypted = await decryptCredentials(
          record.config.credentials || {},
          passphrase
        );

        setApiKey(decrypted.apiKey || "");
        setToken(decrypted.token || "");

        updateNodeData({
          serverUrl: record.config.serverUrl,
          transportType: record.config.transportType,
          selectedTools: record.config.selectedTools || [],
          timeoutMs: record.config.timeoutMs,
          retryAttempts: record.config.retryAttempts,
          savedConfigId: record.id,
          connectionStatus: "connected",
          connectionMessage: `Loaded configuration “${record.name}”.`,
          availableTools: data.availableTools || [],
          unsavedChanges: false
        });
      } catch (error) {
        updateNodeData({
          connectionStatus: "error",
          connectionMessage: `Failed to decrypt credentials: ${error.message}`
        });
      }
    },
    [data.availableTools, library, passphrase, updateNodeData]
  );

  const handleDeleteConfig = useCallback(
    (configId) => {
      if (!configId) return;
      library.handleDelete(configId);
      if (configId === savedConfigId) {
        updateNodeData({
          savedConfigId: null,
          connectionMessage: "Configuration deleted.",
          connectionStatus: "disconnected"
        });
      }
    },
    [library, savedConfigId, updateNodeData]
  );

  const handleExport = useCallback(() => {
    const exported = library.handleExport();
    const blob = new Blob([JSON.stringify(exported, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "mcp-configs.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }, [library]);

  const handleImport = useCallback(
    (file) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const text = event.target?.result;
          if (typeof text !== "string") {
            throw new Error("Invalid file contents.");
          }
          const parsed = JSON.parse(text);
          if (!Array.isArray(parsed)) {
            throw new Error("Expected an array of configurations.");
          }
          library.handleImport(parsed);
          updateNodeData({
            connectionStatus: "connected",
            connectionMessage: "Imported configurations."
          });
        } catch (error) {
          updateNodeData({
            connectionStatus: "error",
            connectionMessage: error.message || "Failed to import configs."
          });
        }
      };
      reader.readAsText(file);
    },
    [library, updateNodeData]
  );

  const toolList = useMemo(() => availableTools || [], [availableTools]);

  useEffect(() => {
    const current = data?.runtimeCredentials || {};
    const nextApiKey = apiKey || null;
    const nextToken = token || null;
    if (current.apiKey === nextApiKey && current.token === nextToken) {
      return;
    }
    updateNodeData({
      runtimeCredentials: {
        apiKey: nextApiKey,
        token: nextToken
      }
    });
  }, [apiKey, data?.runtimeCredentials, token, updateNodeData]);

  return (
    <div
      style={{
        position: "relative",
        padding: "12px 16px",
        borderRadius: "12px",
        background: backgroundColor,
        border: `2px solid ${accentColor}`,
        minWidth: "280px",
        color: textColor,
        boxShadow: selected
          ? `0 0 0 3px ${accentColor}55`
          : "0 10px 20px rgba(15, 23, 42, 0.12)",
        outline: "none"
      }}
    >
      {!hideTarget ? (
        <Handle
          type="target"
          position={Position.Left}
          style={{ width: 12, height: 12, background: accentColor }}
        />
      ) : null}
      {!hideSource ? (
        <>
          <Handle
            type="source"
            id="success"
            position={Position.Right}
            style={{ top: "35%", width: 12, height: 12, background: accentColor }}
          />
          <Handle
            type="source"
            id="status"
            position={Position.Right}
            style={{
              top: "55%",
              width: 12,
              height: 12,
              background: accentColor
            }}
          />
          <Handle
            type="source"
            id="error"
            position={Position.Right}
            style={{
              top: "75%",
              width: 12,
              height: 12,
              background: "#ef4444"
            }}
          />
        </>
      ) : null}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px"
        }}
      >
        <div style={{ fontWeight: 700 }}>{label}</div>
        <div
          title={`Status: ${connectionStatus}`}
          style={{
            width: 12,
            height: 12,
            borderRadius: "50%",
            background: statusColor,
            border: "1px solid rgba(15,23,42,0.1)"
          }}
        />
      </div>
      <div
        style={{
          fontSize: "12px",
          color: "rgba(15, 23, 42, 0.7)",
          marginTop: "6px"
        }}
      >
        {connectionMessage || "Not connected."}
      </div>
      <div
        style={{
          marginTop: "12px",
          display: "flex",
          justifyContent: "space-between",
          gap: "8px"
        }}
      >
        <button
          type="button"
          onClick={togglePanel}
          style={{
            flex: 1,
            padding: "6px 8px",
            borderRadius: "8px",
            border: `1px solid ${accentColor}`,
            background: selected ? "#ffffff" : "#f8fafc",
            cursor: "pointer",
            fontSize: "12px"
          }}
        >
          {isPanelOpen ? "Hide config" : "Configure"} {unsavedIndicator}
        </button>
        <button
          type="button"
          onClick={handleTestConnection}
          disabled={isTesting}
          style={{
            padding: "6px 8px",
            borderRadius: "8px",
            border: "none",
            background: "#2563eb",
            color: "#ffffff",
            cursor: "pointer",
            fontSize: "12px"
          }}
        >
          {isTesting ? "Testing..." : "Test"}
        </button>
      </div>

      {isPanelOpen ? (
        <div
          style={{
            marginTop: "12px",
            padding: "12px",
            borderRadius: "8px",
            background: "#ffffff",
            boxShadow: "inset 0 0 0 1px rgba(15, 23, 42, 0.08)",
            display: "flex",
            flexDirection: "column",
            gap: "10px"
          }}
        >
          <fieldset
            style={{
              border: "1px solid rgba(148, 163, 184, 0.6)",
              borderRadius: "8px",
              padding: "10px"
            }}
          >
            <legend style={{ fontSize: "12px", padding: "0 6px" }}>
              Connection
            </legend>
            <label style={styles.label}>
              MCP Server URL
              <input
                type="url"
                value={serverUrl}
                onChange={(event) => handleFieldChange("serverUrl", event.target.value)}
                placeholder="https://mcp.example.com"
                style={styles.input}
              />
            </label>
            <label style={styles.label}>
              Transport Type
              <select
                value={transportType}
                onChange={(event) =>
                  handleFieldChange("transportType", event.target.value)
                }
                style={styles.input}
              >
                {TRANSPORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label style={styles.label}>
              API Key
              <input
                type="password"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                placeholder="Optional API key"
                style={styles.input}
              />
            </label>
            <label style={styles.label}>
              Token
              <input
                type="password"
                value={token}
                onChange={(event) => setToken(event.target.value)}
                placeholder="Optional token"
                style={styles.input}
              />
            </label>
            <label style={styles.label}>
              Timeout (ms)
              <input
                type="number"
                min={1000}
                step={1000}
                value={timeoutMs}
                onChange={(event) =>
                  handleFieldChange("timeoutMs", Number(event.target.value))
                }
                style={styles.input}
              />
            </label>
            <label style={styles.label}>
              Retry Attempts
              <input
                type="number"
                min={0}
                max={5}
                value={retryAttempts}
                onChange={(event) =>
                  handleFieldChange("retryAttempts", Number(event.target.value))
                }
                style={styles.input}
              />
            </label>
          </fieldset>

          <fieldset
            style={{
              border: "1px solid rgba(148, 163, 184, 0.6)",
              borderRadius: "8px",
              padding: "10px"
            }}
          >
            <legend style={{ fontSize: "12px", padding: "0 6px" }}>
              Tool Selection
            </legend>
            {toolList.length === 0 ? (
              <div style={{ fontSize: "12px", color: "#64748b" }}>
                No tools loaded. Test the connection to fetch available MCP tools.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                {toolList.map((toolName) => (
                  <label key={toolName} style={styles.checkboxRow}>
                    <input
                      type="checkbox"
                      checked={selectedTools.includes(toolName)}
                      onChange={() => handleToolToggle(toolName)}
                    />
                    <span>{toolName}</span>
                  </label>
                ))}
              </div>
            )}
          </fieldset>

          <fieldset
            style={{
              border: "1px solid rgba(148, 163, 184, 0.6)",
              borderRadius: "8px",
              padding: "10px"
            }}
          >
            <legend style={{ fontSize: "12px", padding: "0 6px" }}>
              Saved Configurations
            </legend>
            <label style={styles.label}>
              Encryption Passphrase
              <input
                type="password"
                value={passphrase}
                onChange={(event) => setPassphrase(event.target.value)}
                placeholder="Required for save/load"
                style={styles.input}
              />
            </label>

            <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
              <button
                type="button"
                onClick={() => {
                  const name = prompt("Configuration name");
                  if (!name) return;
                  const description = prompt("Description (optional)") || "";
                  handleSaveConfig(name, description);
                }}
                style={styles.secondaryButton}
              >
                Save
              </button>
              <button
                type="button"
                onClick={handleExport}
                style={styles.secondaryButton}
              >
                Export
              </button>
              <label style={{ ...styles.secondaryButton, display: "inline-block" }}>
                Import
                <input
                  type="file"
                  accept="application/json"
                  style={{ display: "none" }}
                  onChange={(event) => handleImport(event.target.files?.[0])}
                />
              </label>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {library.items.length === 0 ? (
                <div style={{ fontSize: "12px", color: "#64748b" }}>
                  No saved configurations yet.
                </div>
              ) : (
                library.items.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      border: `1px solid rgba(148, 163, 184, 0.6)`,
                      borderRadius: "6px",
                      padding: "6px 8px",
                      background:
                        item.id === savedConfigId ? "rgba(37, 99, 235, 0.08)" : "#f8fafc"
                    }}
                  >
                    <div style={{ fontSize: "12px", fontWeight: 600 }}>
                      {item.name}
                    </div>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        style={styles.linkButton}
                        onClick={() => handleLoadConfig(item.id)}
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        style={styles.linkButton}
                        onClick={() => handleDeleteConfig(item.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </fieldset>
        </div>
      ) : null}
    </div>
  );
}

const styles = {
  label: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    fontSize: "12px",
    marginBottom: "8px",
    color: "#1e293b"
  },
  input: {
    padding: "8px",
    borderRadius: "6px",
    border: "1px solid rgba(148, 163, 184, 0.6)",
    fontSize: "13px"
  },
  checkboxRow: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    fontSize: "12px"
  },
  secondaryButton: {
    flex: 1,
    padding: "6px 8px",
    borderRadius: "6px",
    border: "1px solid rgba(148, 163, 184, 0.6)",
    background: "#f8fafc",
    fontSize: "12px",
    cursor: "pointer"
  },
  linkButton: {
    border: "none",
    background: "none",
    color: "#2563eb",
    fontSize: "12px",
    cursor: "pointer"
  }
};

function generateId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `mcp-${Math.random().toString(36).slice(2, 12)}`;
}
