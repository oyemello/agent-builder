# Agent Builder v2

A powerful, node-based visual editor for building AI Agents and automation workflows.

## Nodes & Functionality

### Core Nodes

- **AI Agent (GPT-4)**: The brain of your workflow. It accepts:
    - **System Inputs** (Top): Connect `File Input` or other text nodes here to define the agent's persona and instructions.
    - **User Input** (Left): The primary user query or trigger message.
    - **Tools** (Bottom): Connect `HTTPS Request` or `Memory` nodes here to give the agent capabilities.
    - **Output** (Right): The generated response.

- **User Input**: The entry point for chat-based workflows. It captures the message sent by the user in the chat interface.

- **Output**: The final destination for data. Connect the AI Agent's output here to display the response back to the user.

- **Memory**: Stores conversation history. Connect this to the **bottom** (`Tools`) handle of the AI Agent node.
    - *Functionality*: It automatically fetches previous chat history for the active session and appends the new interaction after generation, enabling context-aware conversations.

### Utility & Input Nodes

- **File Input (System Prompt)**: Upload text files or enter raw text to serve as system prompts or context. Connect multiple of these to the AI Agent's top handle to combine instructions.

- **Webhook**: Acts as an alternative trigger. When activated, it provides a unique URL that, when hit, starts the workflow with the provided payload.

### Integration Nodes

- **HTTPS Request**: Make external API calls.
    - *Usage*: Connect to the **bottom** (`Tools`) handle of the AI Agent. The agent can decide to call this tool if its description matches the user's intent.
    - *Configuration*: Supports GET/POST/PUT/DELETE, custom headers, and JSON bodies.

- **MCP Connector**: (Context Protocol Connector)
    - *Status*: ⚠️ **Currently Non-Functional / In Development**
    - *Intended Purpose*: Will allow connecting to Model Context Protocol (MCP) servers to dynamically discover and use external tools.

## Getting Started

1.  **Run the Server**: `npm run dev`
2.  **Build a Flow**: Drag nodes from the sidebar, connect them, and click "Run" (or use the Chat interface).
3.  **Activate API**: Toggle "Activate" to expose your workflow as a live API endpoint.

## Deployment

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new).
