# MCP Connector Node

This directory contains the reusable MCP Connector node for React Flow. The node lets users connect to Model Context Protocol servers, manage saved configurations, and execute MCP tools as part of a flow.

## Key Files

- `MCPNode.jsx` – Visual node component with connection status, configuration panel, and saved configuration actions.
- `useMcpConfigLibrary.js` – React hook wrapping the persistent storage helpers.
- `lib/mcp/encryption.js` – Browser-side encryption helpers (AES-GCM + PBKDF2).
- `lib/mcp/storage.js` – CRUD helpers for saving encrypted MCP configurations in `localStorage`.
- `lib/mcp/types.d.ts` – Shared TypeScript types for consumers that use TypeScript.

## Usage

1. Drag the **MCP Connector** node onto the canvas.
2. Expand the configuration panel and provide:
   - Server URL and transport type (HTTP supported in this prototype).
   - Credentials (API key or token) and an encryption passphrase.
   - Timeout and retry settings.
3. Click **Test** to fetch available MCP tools from the configured server.
4. Select the tools to expose in the flow.
5. Save the configuration with a friendly name (credentials are encrypted with the passphrase).
6. Connect the node’s handles to upstream triggers and downstream consumers.
7. Run the flow. Tool outputs are surfaced on the node and inside the inspector.

### Persistent Storage

Configurations are stored in `localStorage` under the key `mcpNodeConfigs_v1`. Credentials are encrypted with AES-GCM; the user-supplied passphrase is required to decrypt them when loading a saved configuration. Export/import allows sharing or backing up configurations as JSON files.

### Status Outputs

The MCP node exposes three output handles:

- **Success** – Fires when all selected tools execute successfully.
- **Status** – Fires for partial success (some tools succeeded/failed).
- **Error** – Fires when no selected tool runs successfully.

Downstream nodes can inspect `context.vars.mcp[nodeId]` to consume raw tool responses.
