import React, { useCallback } from 'react';
import { Position, Handle, useStore } from 'reactflow';
import { BaseNode } from './BaseNode';
import { FaPlus } from 'react-icons/fa';
import useFlowStore from '@/store/flowStore';

const connectionSelector = (state) => ({
    connectionNodeId: state.connectionNodeId,
    connectionHandleType: state.connectionHandleType
});

export const AIAgentNode = ({ id, data, selected }) => {
    const addNode = useFlowStore((state) => state.addNode);
    const edges = useFlowStore((state) => state.edges);
    const setEdges = useFlowStore((state) => state.setEdges);
    const { connectionNodeId, connectionHandleType } = useStore(connectionSelector);
    const isConnecting = !!connectionNodeId;
    const handles = [
        { type: 'target', position: Position.Left, id: 'user' },
        { type: 'source', position: Position.Right, id: 'out' },
        { type: 'target', position: Position.Top, id: 'system' },
        { type: 'source', position: Position.Bottom, id: 'tools' }
    ];

    // Migration effect: Fix legacy dynamic handle IDs (system-0 -> system, tools-0 -> tools)
    React.useEffect(() => {
        const needsMigration = edges.some(e =>
            (e.target === id && e.targetHandle && e.targetHandle.match(/^system-\d+$/)) ||
            (e.source === id && e.sourceHandle && e.sourceHandle.match(/^tools-\d+$/))
        );

        if (needsMigration) {
            setEdges(edges.map(e => {
                if (e.target === id && e.targetHandle && e.targetHandle.match(/^system-\d+$/)) {
                    return { ...e, targetHandle: 'system' };
                }
                if (e.source === id && e.sourceHandle && e.sourceHandle.match(/^tools-\d+$/)) {
                    return { ...e, sourceHandle: 'tools' };
                }
                return e;
            }));
        }
    }, [edges, id, setEdges]);

    const handleAddTool = useCallback(() => {
        // Calculate position for new node (below current node)
        // In a real app, we'd need the current node's position from the store or props
        // For now, we'll just add it at a slight offset, user can drag it
        addNode('httpsNode', { x: 100, y: 100 });
    }, [addNode]);

    return (
        <BaseNode
            id={id}
            selected={selected}
            title="AI Agent"
            handles={handles}
            handleClassName="bg-purple-200 dark:bg-purple-900"
            className="border-purple-200 dark:border-purple-900 min-w-[250px]"
        >
            <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-white dark:bg-black border border-slate-200 dark:border-slate-800 flex items-center justify-center overflow-hidden p-2">
                        <img src="/OpenAI-black-monoblossom.svg" alt="OpenAI" className="w-full h-full object-contain dark:invert" />
                    </div>
                    <div className="flex-1">
                        <div className="text-sm font-medium">GPT-4 Agent</div>
                    </div>
                </div>

                {/* System Prompt Indicator */}
                {data.systemPrompt && (
                    <div className="text-xs bg-slate-100 dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-700 truncate">
                        <span className="font-semibold">System:</span> {data.systemPrompt.slice(0, 30)}...
                    </div>
                )}


            </div>
        </BaseNode>
    );
};
