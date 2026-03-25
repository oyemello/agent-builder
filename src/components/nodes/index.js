import { StartNode } from './StartNode';
import { InputNode } from './InputNode';
import { OutputNode } from './OutputNode';
import { AIAgentNode } from './AIAgentNode';
import { FilePromptNode } from './FilePromptNode';
import { MCPConnectorNode } from './MCPConnectorNode';
import { HTTPSNode } from './HTTPSNode';
import { HTTPTriggerNode } from './HTTPTriggerNode';
import { HTTPRequestNode } from './HTTPRequestNode';
import { AgentNode } from './AgentNode';
import { WebhookNode } from './WebhookNode';
import { MemoryNode } from './MemoryNode';

export const nodeTypes = {
    input: InputNode,
    output: OutputNode,
    aiAgent: AIAgentNode,
    filePrompt: FilePromptNode,
    mcpConnector: MCPConnectorNode,
    httpsNode: HTTPSNode,
    httpTrigger: HTTPTriggerNode,
    httpRequest: HTTPRequestNode,
    agentNode: AgentNode,
    webhookNode: WebhookNode,
    memoryNode: MemoryNode,
};
