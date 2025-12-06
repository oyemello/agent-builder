import { NextResponse } from 'next/server';
import { getActiveWorkflow } from '@/lib/activeWorkflowStore';
import { executeWorkflow } from '@/lib/workflowEngine';

export async function POST(request, { params }) {
    const { id } = await params;

    const workflow = getActiveWorkflow();
    if (!workflow) {
        return NextResponse.json({ error: "No active workflow" }, { status: 404 });
    }

    // Clone nodes/edges to avoid mutating the store directly during execution
    const nodes = JSON.parse(JSON.stringify(workflow.nodes));
    const edges = JSON.parse(JSON.stringify(workflow.edges));

    // Find matching Webhook Node
    // Check both "path" (e.g. "my-test") and "/path" (e.g. "/my-test")
    const webhookNode = nodes.find(n =>
        n.type === 'webhookNode' &&
        (n.data.path === id || n.data.path === `/${id}` || n.id === id)
    );

    if (!webhookNode) {
        return NextResponse.json({ error: "Webhook not found in active workflow" }, { status: 404 });
    }

    // Parse Request
    let body = {};
    try { body = await request.json(); } catch (e) { }

    // Inject Data into Webhook Node
    // We set it in 'data.output' so the executeWorkflow logic picks it up
    webhookNode.data.output = {
        body,
        query: Object.fromEntries(request.nextUrl.searchParams),
        headers: Object.fromEntries(request.headers),
        method: request.method,
        timestamp: new Date().toISOString()
    };

    // Check Respond Mode
    const respondMode = webhookNode.data.respondMode || 'immediate';
    console.log(`[Production Webhook] Respond Mode: ${respondMode}`);

    if (respondMode === 'immediate') {
        // Execute asynchronously and return immediately
        executeWorkflow(nodes, edges).catch(err => console.error("Async workflow error:", err));
        return NextResponse.json({ message: "Webhook received, workflow started" });
    }

    // Execute and wait for result
    console.log(`[Production Webhook] Executing workflow for ${id}`);

    // We don't pass callbacks because we don't have a UI to update
    const result = await executeWorkflow(nodes, edges);

    if (result.output) {
        // If the output is an object with body/status, use that (standard response format). 
        // Otherwise just return the output as JSON.
        const status = result.output.status || 200;
        const responseBody = result.output.body || result.output;

        // If responseBody is a string, return it as text/json depending on content
        return NextResponse.json(responseBody, { status });
    }

    return NextResponse.json({ message: "Workflow executed successfully" });
}

// Handle GET requests too (optional, but good for testing)
export async function GET(request, { params }) {
    return POST(request, { params });
}
