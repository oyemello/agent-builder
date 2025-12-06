'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import clsx from 'clsx';
import { MaterialIcon } from './CustomIcons';
import useFlowStore from '@/store/flowStore';
import { executeWorkflow } from '@/lib/workflowEngine';

const SidebarButton = ({ label, icon: IconOrName, color, isCollapsed, onClick, isActive, disabled }) => {
    return (
        <div
            className={clsx(
                "flex items-center py-[15px] px-[15px] mb-0 rounded-lg cursor-pointer active:scale-95 border bg-white dark:bg-slate-800 transition-all duration-300 ease-in-out overflow-hidden",
                color,
                isCollapsed ? "w-[50px] h-[50px] gap-3" : "w-full h-[50px] gap-3",
                isActive && "ring-2 ring-offset-2 ring-green-500",
                disabled && "opacity-50 cursor-not-allowed active:scale-100"
            )}
            onClick={!disabled ? onClick : undefined}
            title={isCollapsed ? label : undefined}
        >
            <div className="flex-shrink-0 flex items-center justify-center w-[20px] h-[20px]">
                {typeof IconOrName === 'string' ? (
                    <MaterialIcon name={IconOrName} className={clsx("text-[20px]")} />
                ) : (
                    <IconOrName className={clsx("w-[20px] h-[20px]")} />
                )}
            </div>
            <span className={clsx(
                "text-sm font-medium whitespace-nowrap transition-all ease-in-out",
                isCollapsed ? "opacity-0 w-0 duration-200" : "opacity-100 w-auto duration-300 delay-100"
            )}>
                {label}
            </span>
        </div>
    );
};

export default function RightSidebar() {
    const [isCollapsed, setIsCollapsed] = useState(false);

    const {
        nodes,
        edges,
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
        reactFlowInstance
    } = useFlowStore();

    const handleToggleActive = async () => {
        const newState = !isActive;
        setIsActive(newState);
        try {
            if (newState) {
                // Get fresh state directly from store to avoid stale closures
                const { nodes: currentNodes, edges: currentEdges } = useFlowStore.getState();

                await fetch('/api/workflow/activate', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ nodes: currentNodes, edges: currentEdges })
                });
            } else {
                await fetch('/api/workflow/activate', { method: 'DELETE' });
            }
        } catch (error) {
            console.error("Failed to toggle workflow activation:", error);
        }
    };

    const handleRun = async () => {
        if (isRunning) return;
        setIsRunning(true);
        try {
            await executeWorkflow(nodes, edges, (id) => setActiveNodeId(id), (id, data) => {
                setNodes((prevNodes) => prevNodes.map(node =>
                    node.id === id ? { ...node, data: { ...node.data, ...data } } : node
                ));
            });
        } catch (error) {
            console.error("Workflow execution failed:", error);
        } finally {
            setIsRunning(false);
            setActiveNodeId(null);
        }
    };

    const handleClear = () => {
        setNodes([]);
        setEdges([]);
        useFlowStore.setState({ nodeId: 1 });
    };

    const handleDownload = () => {
        const flow = {
            nodes,
            edges,
            viewport: reactFlowInstance?.getViewport() || { x: 0, y: 0, zoom: 1 },
        };

        const jsonString = JSON.stringify(flow, null, 2);
        const blob = new Blob([jsonString], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "workflow.json";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const handleUploadClick = () => {
        document.getElementById('workflow-upload-right').click();
    };

    const handleUpload = (event) => {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const flow = JSON.parse(e.target.result);
                if (flow.nodes && flow.edges) {
                    setNodes(flow.nodes || []);
                    setEdges(flow.edges || []);
                    if (flow.viewport && reactFlowInstance) {
                        const { x = 0, y = 0, zoom = 1 } = flow.viewport;
                        reactFlowInstance.setViewport({ x, y, zoom });
                    }
                }
            } catch (error) {
                console.error("Failed to parse workflow file:", error);
            }
        };
        reader.readAsText(file);
        event.target.value = '';
    };

    return (
        <aside
            className={clsx(
                "h-full bg-slate-50/50 dark:bg-slate-950 border-l transition-all duration-300 ease-in-out flex flex-col overflow-hidden",
                isCollapsed ? "w-[82px] p-4" : "w-64 p-4"
            )}
        >
            <div
                className={clsx(
                    "flex items-center py-3 px-[15px] mb-4 rounded-lg bg-white dark:bg-slate-800 transition-all duration-300 ease-in-out cursor-pointer overflow-hidden",
                    isCollapsed ? "w-[50px] h-[50px] gap-3" : "w-full h-[50px] gap-3"
                )}
                onClick={() => setIsCollapsed(!isCollapsed)}
                title={isCollapsed ? "Expand" : "Collapse"}
            >
                <div className="flex-shrink-0 flex items-center justify-center w-[20px] h-[20px]">
                    <MaterialIcon name="dock_to_left" filled={!isCollapsed} className="text-[20px] hover:opacity-50 transition-opacity" />
                </div>
                <span className={clsx(
                    "text-sm font-medium whitespace-nowrap transition-all ease-in-out",
                    isCollapsed ? "opacity-0 w-0 duration-200" : "opacity-100 w-auto duration-300 delay-100"
                )}>
                    Controls
                </span>
            </div>

            <div className={clsx("flex flex-col gap-4 transition-all duration-300 ease-in-out")}>
                <SidebarButton
                    label={isActive ? "Active" : "Inactive"}
                    icon={isActive ? "toggle_on" : "toggle_off"}
                    color={isActive ? "text-green-600 border-green-200 hover:border-green-400" : "text-slate-500 border-slate-200 hover:border-slate-400"}
                    isCollapsed={isCollapsed}
                    onClick={handleToggleActive}
                />

                <SidebarButton
                    label={isRunning ? "Running..." : "Run Workflow"}
                    icon="play_arrow"
                    color={isRunning ? "text-slate-400 border-slate-200" : "text-green-600 border-green-200 hover:border-green-400"}
                    isCollapsed={isCollapsed}
                    onClick={handleRun}
                    disabled={isRunning}
                />

                <SidebarButton
                    label={isLocked ? "Locked" : "Unlocked"}
                    icon={isLocked ? "lock" : "lock_open"}
                    color={isLocked ? "text-red-500 border-red-200 hover:border-red-400" : "text-slate-500 border-slate-200 hover:border-slate-400"}
                    isCollapsed={isCollapsed}
                    onClick={toggleLock}
                />

                <SidebarButton
                    label="Download JSON"
                    icon="download"
                    color="text-blue-500 border-blue-200 hover:border-blue-400"
                    isCollapsed={isCollapsed}
                    onClick={handleDownload}
                />

                <SidebarButton
                    label="Upload JSON"
                    icon="upload"
                    color="text-purple-500 border-purple-200 hover:border-purple-400"
                    isCollapsed={isCollapsed}
                    onClick={handleUploadClick}
                />
                <input
                    id="workflow-upload-right"
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={handleUpload}
                />

                <SidebarButton
                    label="Clear Canvas"
                    icon="cancel"
                    color="text-slate-500 border-slate-200 hover:border-slate-400"
                    isCollapsed={isCollapsed}
                    onClick={handleClear}
                />
            </div>
        </aside>
    );
}
