import { create } from 'zustand';
import {
    addEdge,
    applyNodeChanges,
    applyEdgeChanges,
} from 'reactflow';
import { v4 as uuidv4 } from 'uuid';

const useFlowStore = create((set, get) => ({
    nodes: [
        { id: 'input-1', type: 'input', position: { x: 50, y: 300 }, data: { label: 'Input' } },
        { id: 'aiAgent-1', type: 'aiAgent', position: { x: 450, y: 300 }, data: { label: 'AI Agent' } },
        { id: 'output-1', type: 'output', position: { x: 850, y: 300 }, data: { label: 'Output' } },
        { id: 'filePrompt-1', type: 'filePrompt', position: { x: 450, y: 50 }, data: { label: 'System Prompt' } },
    ],
    edges: [
        { id: 'e2', source: 'input-1', sourceHandle: 'out', target: 'aiAgent-1', targetHandle: 'user' },
        { id: 'e3', source: 'aiAgent-1', sourceHandle: 'out', target: 'output-1', targetHandle: 'in' },
        { id: 'e4', source: 'filePrompt-1', sourceHandle: 'out', target: 'aiAgent-1', targetHandle: 'system' },
    ],
    activeNodeId: null,
    isRunning: false,
    isLocked: false,
    isActive: false,

    onNodesChange: (changes) => {
        set({
            nodes: applyNodeChanges(changes, get().nodes),
        });
    },

    onEdgesChange: (changes) => {
        set({
            edges: applyEdgeChanges(changes, get().edges),
        });
    },

    onConnect: (connection) => {
        set({
            edges: addEdge(connection, get().edges),
        });
    },

    addNode: (type, position) => {
        const newNode = {
            id: uuidv4(),
            type,
            position,
            data: { label: `${type} node` },
        };
        set({ nodes: [...get().nodes, newNode] });
    },

    updateNodeData: (id, data) => {
        set({
            nodes: get().nodes.map((node) =>
                node.id === id
                    ? { ...node, data: { ...node.data, ...data } }
                    : node
            ),
        });
    },

    setNodes: (nodes) => set((state) => ({
        nodes: typeof nodes === 'function' ? nodes(state.nodes) : nodes
    })),
    setEdges: (edges) => set((state) => ({
        edges: typeof edges === 'function' ? edges(state.edges) : edges
    })),

    setActiveNodeId: (id) => set({ activeNodeId: id }),
    setIsRunning: (isRunning) => set({ isRunning }),
    toggleLock: () => set((state) => ({ isLocked: !state.isLocked })),
    setIsActive: (isActive) => set({ isActive }),
    reactFlowInstance: null,
    setReactFlowInstance: (instance) => set({ reactFlowInstance: instance }),
}));

export default useFlowStore;
