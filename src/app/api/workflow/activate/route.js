import { NextResponse } from 'next/server';
import { setActiveWorkflow, clearActiveWorkflow } from '@/lib/activeWorkflowStore';

export async function POST(request) {
    try {
        const body = await request.json();
        const { nodes, edges } = body;

        if (!nodes || !edges) {
            return NextResponse.json({ error: "Missing nodes or edges" }, { status: 400 });
        }

        setActiveWorkflow({ nodes, edges });
        console.log("[Workflow] Activated");

        return NextResponse.json({ success: true, message: "Workflow activated" });
    } catch (error) {
        console.error("Activation error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

export async function DELETE() {
    clearActiveWorkflow();
    console.log("[Workflow] Deactivated");
    return NextResponse.json({ success: true, message: "Workflow deactivated" });
}
