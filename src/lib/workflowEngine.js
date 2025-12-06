import { getSessionHistory, addMessageToSession } from './memoryStore';
// Helper to find the start node
const findStartNode = (nodes) => {
    return nodes.find((node) => node.type === 'start');
};

// Helper to find connected nodes
const getConnectedNodes = (nodeId, edges) => {
    return edges
        .filter((edge) => edge.source === nodeId)
        .map((edge) => edge.target);
};

// Helper to get input data from previous nodes
const getNodeInput = (nodeId, edges, nodes) => {
    const incomingEdges = edges.filter((edge) => edge.target === nodeId);
    const inputs = {};

    incomingEdges.forEach((edge) => {
        const sourceNode = nodes.find((n) => n.id === edge.source);
        if (sourceNode) {
            // In a real app, we'd pass specific output keys. 
            // For now, we just merge the whole data object.
            Object.assign(inputs, sourceNode.data);
        }
    });

    return inputs;
};

export const executeHTTPS = async (node) => {
    const {
        url,
        method = 'GET',
        headers = {},
        queryParameters = {},
        body = {},
        bodyContentType = 'json'
    } = node.data;

    if (!url) throw new Error("URL is required");

    // Construct URL with query params
    const urlObj = new URL(url);
    if (queryParameters.mode === 'json' && queryParameters.json) {
        try {
            const params = JSON.parse(queryParameters.json);
            Object.entries(params).forEach(([k, v]) => urlObj.searchParams.append(k, v));
        } catch (e) { console.error("Invalid Query JSON", e); }
    } else if (queryParameters.fields) {
        queryParameters.fields.forEach(({ key, value }) => {
            if (key) urlObj.searchParams.append(key, value);
        });
    }

    // Construct Headers
    const finalHeaders = {};
    if (headers.mode === 'json' && headers.json) {
        try {
            Object.assign(finalHeaders, JSON.parse(headers.json));
        } catch (e) { console.error("Invalid Headers JSON", e); }
    } else if (headers.fields) {
        headers.fields.forEach(({ key, value }) => {
            if (key) finalHeaders[key] = value;
        });
    }

    // Construct Body
    let finalBody = undefined;
    if (method !== 'GET' && method !== 'HEAD') {
        if (bodyContentType === 'json') {
            finalHeaders['Content-Type'] = 'application/json';
            finalBody = body.json; // Assuming it's already a string or we parse/stringify
        } else if (bodyContentType === 'raw') {
            finalBody = body.json; // Reusing json field for raw text
        }
        // TODO: Handle form-data/urlencoded if needed
    }

    const response = await fetch(urlObj.toString(), {
        method,
        headers: finalHeaders,
        body: finalBody
    });

    const contentType = response.headers.get("content-type");
    let result;
    if (contentType && contentType.includes("application/json")) {
        result = await response.json();
    } else {
        result = await response.text();
    }

    return {
        status: response.status,
        data: result
    };
};

export const executeWorkflow = async (
    nodes,
    edges,
    setActiveNodeId = () => { },
    updateNodeData = () => { }
) => {
    // Find entry point: Input node or any node with no incoming edges
    // For server-side webhook, we might want to start specifically at the matching webhook node.
    // But for now, let's stick to the general logic or allow passing a startNodeId.

    const startNode = nodes.find(n => n.type === 'input') ||
        nodes.find(n => !edges.some(e => e.target === n.id));

    if (!startNode) {
        console.error('No entry point found');
        return { error: "No entry point found" };
    }

    // Create a local mutable copy to track state during this execution run
    let localNodes = JSON.parse(JSON.stringify(nodes));

    // Simple BFS/Queue-based execution
    const queue = [startNode.id];
    const visited = new Set();
    let finalOutput = null;

    while (queue.length > 0) {
        const currentNodeId = queue.shift();

        if (!currentNodeId || visited.has(currentNodeId)) continue;

        visited.add(currentNodeId);
        setActiveNodeId(currentNodeId);

        const currentNode = localNodes.find((n) => n.id === currentNodeId);
        if (!currentNode) continue;

        // Execute Node Logic
        try {
            console.log(`Executing node: ${currentNode.type} (${currentNode.id})`);

            // Simulate async work & visual feedback delay (only if client-side)
            if (typeof window !== 'undefined') {
                await new Promise((resolve) => setTimeout(resolve, 800));
            }

            // Helper to update both local state and UI
            const handleUpdate = (id, data) => {
                // Update local state
                const nodeIndex = localNodes.findIndex(n => n.id === id);
                if (nodeIndex !== -1) {
                    localNodes[nodeIndex].data = { ...localNodes[nodeIndex].data, ...data };
                }
                // Update UI
                updateNodeData(id, data);

                // Track output
                if (data.output) {
                    finalOutput = data.output;
                }
            };

            // Node-specific logic
            switch (currentNode.type) {
                // ... (Keep existing switch cases)
                case 'input':
                    break;

                case 'webhookNode': {
                    const { authType, respondMode, responseCode, authToken } = currentNode.data;
                    console.log(`[Webhook] Triggered. Auth: ${authType}, Respond: ${respondMode}`);

                    // If this is the start node and we have initial data (passed from server), use it.
                    // The server will inject data into the node before calling executeWorkflow.

                    handleUpdate(currentNodeId, {
                        output: currentNode.data.output || { message: "Webhook triggered" }
                    });
                    break;
                }



                case 'aiAgent':
                    // Fetch inputs from specific handles
                    const systemInputEdges = edges.filter(e => e.target === currentNodeId && e.targetHandle === 'system');
                    const userInputEdge = edges.find(e => e.target === currentNodeId && e.targetHandle === 'user');

                    // Check for Memory Node (connected via 'tools' handle pointing TO the memory node)
                    // The AI Agent connects TO the memory node.
                    const outgoingEdges = edges.filter(e => e.source === currentNodeId);
                    const memoryEdge = outgoingEdges.find(e => {
                        const targetNode = localNodes.find(n => n.id === e.target);
                        return targetNode && targetNode.type === 'memoryNode';
                    });

                    let systemPrompt = currentNode.data.systemPrompt || '';
                    let userPrompt = "Hello";
                    let sessionId = null;

                    // 1. Get System Prompt(s)
                    if (systemInputEdges.length > 0) {
                        const prompts = {};
                        let hasContent = false;

                        systemInputEdges.forEach(edge => {
                            const spNode = localNodes.find(n => n.id === edge.source);
                            if (spNode) {
                                // Skip memory node in case it was somehow connected here
                                if (spNode.type === 'memoryNode') return;

                                const content = spNode.data.content || spNode.data.output || spNode.data.value || '';
                                if (content) {
                                    const fileName = spNode.data.fileName || `prompt-${spNode.id}`;
                                    prompts[fileName] = content;
                                    hasContent = true;
                                }
                            }
                        });

                        if (hasContent) {
                            systemPrompt = JSON.stringify({ prompts }, null, 2);
                        }
                    }

                    // 2. Get User Prompt & Session ID
                    if (userInputEdge) {
                        const userNode = localNodes.find(n => n.id === userInputEdge.source);
                        if (userNode) {
                            const output = userNode.data.output || userNode.data.value;

                            // Try to extract sessionId from the input object if available
                            if (typeof output === 'object') {
                                userPrompt = JSON.stringify(output, null, 2);
                                // Check for sessionId in body, query, or root
                                sessionId = output.body?.sessionId || output.query?.sessionId || output.sessionId;
                            } else {
                                userPrompt = output;
                            }
                        }
                    }

                    // 3. Handle Memory
                    if (memoryEdge && sessionId) {
                        const memoryNode = localNodes.find(n => n.id === memoryEdge.target);
                        const sessionKey = memoryNode.data.sessionKey || 'sessionId';
                        // We already extracted sessionId based on the assumption it's passed in.
                        // If the user configured a different key, we should look for that.

                        // Fallback: If sessionId wasn't found in defaults, check if the input object uses the custom key
                        if (!sessionId && userInputEdge) {
                            const userNode = localNodes.find(n => n.id === userInputEdge.source);
                            const output = userNode.data.output;
                            if (output && typeof output === 'object') {
                                sessionId = output.body?.[sessionKey] || output.query?.[sessionKey] || output[sessionKey];
                            }
                        }

                        if (sessionId) {
                            console.log(`[Memory] Active for session: ${sessionId}`);
                            const history = getSessionHistory(sessionId);

                            // Format history for the AI
                            const historyText = history.map(msg => `${msg.role}: ${msg.content}`).join('\n');
                            if (historyText) {
                                systemPrompt += `\n\nConversation History:\n${historyText}`;
                            }
                        }
                    }

                    // ... (Tools handling remains the same)
                    const toolEdges = edges.filter(e => e.source === currentNodeId && e.sourceHandle === 'tools');
                    let toolOutputs = "";

                    for (const edge of toolEdges) {
                        const toolNode = localNodes.find(n => n.id === edge.target);
                        if (!toolNode) continue;

                        // Skip memory node as tool, we handled it
                        if (toolNode.type === 'memoryNode') continue;

                        if (toolNode.type === 'httpsNode') {
                            try {
                                console.log(`Executing Tool: ${toolNode.type} (${toolNode.id})`);
                                const result = await executeHTTPS(toolNode);
                                toolOutputs += `\n[Tool Output - ${toolNode.data.label || 'HTTPS Request'}]\n${JSON.stringify(result.data, null, 2)}\n`;
                                handleUpdate(toolNode.id, { output: result.data, status: result.status });
                            } catch (err) {
                                toolOutputs += `\n[Tool Error - ${toolNode.id}] ${err.message}\n`;
                                handleUpdate(toolNode.id, { hasError: true, error: err.message });
                            }
                        } else if (toolNode.type === 'mcpConnector') {
                            const { sseEndpoint, toolSelection, toolList } = toolNode.data;
                            toolOutputs += `\n[MCP Tool - ${sseEndpoint}]\nStatus: Connected\nAvailable Tools: ${toolSelection === 'all' ? 'All' : toolList}\n`;
                            handleUpdate(toolNode.id, { output: { status: "Connected", tools: toolSelection } });
                        }
                    }

                    // Call AI API
                    const prompt = userPrompt + (toolOutputs ? `\n\nContext from Tools:${toolOutputs}` : "");

                    try {
                        const baseUrl = typeof window !== 'undefined' ? '' : 'http://localhost:3001';
                        // In valid URL, localhost might need to be specific if running server-side
                        const apiUrl = typeof window === 'undefined' ? 'http://127.0.0.1:3001/api/ai' : '/api/ai';

                        const response = await fetch(apiUrl, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ prompt, systemPrompt })
                        });

                        const data = await response.json();
                        const aiOutput = data.result || data.error;

                        handleUpdate(currentNodeId, { output: aiOutput });

                        // Save to Memory
                        if (memoryEdge && sessionId) {
                            addMessageToSession(sessionId, { role: 'user', content: userPrompt });
                            addMessageToSession(sessionId, { role: 'assistant', content: aiOutput });
                            console.log(`[Memory] Saved interaction for session: ${sessionId}`);
                        }

                    } catch (err) {
                        handleUpdate(currentNodeId, { output: "Failed to call AI" });
                    }
                    break;

                case 'httpsNode':
                    try {
                        const result = await executeHTTPS(currentNode);
                        handleUpdate(currentNodeId, { output: result.data, status: result.status });
                    } catch (err) {
                        handleUpdate(currentNodeId, { hasError: true, error: err.message });
                    }
                    break;

                case 'output':
                    const outputInputs = getNodeInput(currentNodeId, edges, localNodes);
                    // Look for 'output' key from AI agent or similar
                    const outputText = outputInputs.output || outputInputs.value || JSON.stringify(outputInputs);
                    handleUpdate(currentNodeId, { output: outputText });
                    break;

                case 'mcpConnector':
                    // Just log the configuration for now
                    const { sseEndpoint, authType, toolSelection } = currentNode.data;
                    console.log(`[MCP] Connecting to ${sseEndpoint}`);
                    console.log(`[MCP] Auth: ${authType}, Tools: ${toolSelection}`);

                    handleUpdate(currentNodeId, {
                        output: {
                            status: "Connected",
                            server: sseEndpoint,
                            tools: toolSelection
                        }
                    });
                    break;
            }

        } catch (error) {
            console.error(`Error executing node ${currentNodeId}:`, error);
            updateNodeData(currentNodeId, { hasError: true });
        }

        // Add next nodes to queue
        const nextNodes = getConnectedNodes(currentNodeId, edges);
        queue.push(...nextNodes);
    }

    setActiveNodeId(null);
    return { success: true, output: finalOutput };
};
