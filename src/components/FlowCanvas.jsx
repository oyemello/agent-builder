'use client';

import React, { useCallback, useEffect, useState } from 'react';
import ReactFlow, {
    Background,
    Controls,
    ReactFlowProvider,
    useReactFlow,

} from 'reactflow';
import 'reactflow/dist/style.css';
import { nodeTypes } from './nodes';
import useFlowStore from '@/store/flowStore';


const Flow = () => {

    const {
        nodes,
        edges,
        onNodesChange,
        onEdgesChange,
        onConnect,
        setNodes,
        setEdges,
        nodeId,
        activeNodeId,
        isRunning,
        isLocked,
        setIsRunning,
        setActiveNodeId,
        toggleLock,
        isActive,
        setIsActive,
        setReactFlowInstance
    } = useFlowStore();

    const onDragOver = useCallback((event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
    }, []);

    const onDrop = useCallback(
        (event) => {
            event.preventDefault();

            const type = event.dataTransfer.getData('application/reactflow');

            // check if the dropped element is valid
            if (typeof type === 'undefined' || !type) {
                return;
            }

            const { reactFlowInstance } = useFlowStore.getState();
            if (!reactFlowInstance) return;

            const position = reactFlowInstance.screenToFlowPosition({
                x: event.clientX,
                y: event.clientY,
            });

            const newNode = {
                id: `${type}-${nodeId}`,
                type,
                position,
                data: { label: `${type} node` },
            };

            setNodes(nodes.concat(newNode));
            useFlowStore.setState({ nodeId: nodeId + 1 });
        },
        [nodeId, setNodes, nodes]
    );



    const nodeTypesMemo = React.useMemo(() => nodeTypes, []);
    const defaultEdgeOptionsMemo = React.useMemo(() => ({
        type: 'smoothstep',
        animated: true,
        style: {
            stroke: '#64748b',
            strokeWidth: 2.5,
            strokeDasharray: '5,5',
            strokeLinecap: 'round',
        },
    }), []);

    return (
        <div className="w-full h-full bg-slate-20 dark:bg-slate-950">
            <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                nodeTypes={nodeTypesMemo}
                onInit={setReactFlowInstance}
                onDragOver={onDragOver}
                onDrop={onDrop}
                fitView
                defaultEdgeOptions={defaultEdgeOptionsMemo}
                nodesDraggable={!isLocked}
                nodesConnectable={!isLocked}
                elementsSelectable={!isLocked}
                proOptions={{ hideAttribution: true }}
            >
                <Background gap={12} size={1} />
                <Controls />


            </ReactFlow>
        </div>
    );
};

export default function FlowCanvas() {
    return (
        <ReactFlowProvider>
            <Flow />
        </ReactFlowProvider>
    );
}
