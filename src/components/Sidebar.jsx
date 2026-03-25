'use client';

import React, { useState } from 'react';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import clsx from 'clsx';

import { McpIcon, WebhookIcon, MaterialIcon } from './CustomIcons';

const SidebarItem = ({ type, label, icon: IconOrName, color, isCollapsed }) => {
    const onDragStart = (event, nodeType) => {
        event.dataTransfer.setData('application/reactflow', nodeType);
        event.dataTransfer.effectAllowed = 'move';
    };

    return (
        <div
            className={clsx(
                "flex items-center py-[15px] px-[15px] mb-0 rounded-lg cursor-grab active:cursor-grabbing border bg-white dark:bg-slate-800 transition-all duration-300 ease-in-out overflow-hidden",
                color,
                isCollapsed ? "w-[50px] h-[50px] gap-3" : "w-full h-[50px] gap-3"
            )}
            onDragStart={(event) => onDragStart(event, type)}
            draggable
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

export default function Sidebar() {
    const [isCollapsed, setIsCollapsed] = useState(false);

    return (
        <aside
            className={clsx(
                "h-full bg-slate-50/50 dark:bg-slate-950 border-r transition-all duration-300 ease-in-out flex flex-col overflow-hidden",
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
                    <MaterialIcon name="dock_to_right" filled={!isCollapsed} className="text-[20px] hover:opacity-50 transition-opacity" />
                </div>
                <span className={clsx(
                    "text-sm font-medium whitespace-nowrap transition-all ease-in-out",
                    isCollapsed ? "opacity-0 w-0 duration-200" : "opacity-100 w-auto duration-300 delay-100"
                )}>
                    Components
                </span>
            </div>

            <div className={clsx("flex flex-col gap-4 transition-all duration-300 ease-in-out")}>
                <SidebarItem type="input" label="Input" icon="input" color="text-blue-500 border-blue-200 hover:border-blue-400" isCollapsed={isCollapsed} />
                <SidebarItem type="output" label="Output" icon="output" color="text-slate-500 border-slate-200 hover:border-slate-400" isCollapsed={isCollapsed} />
                <SidebarItem type="aiAgent" label="AI Agent" icon="star_shine" color="text-purple-500 border-purple-200 hover:border-purple-400" isCollapsed={isCollapsed} />
                <SidebarItem type="filePrompt" label="File Prompt" icon="chat_paste_go" color="text-orange-500 border-orange-200 hover:border-orange-400" isCollapsed={isCollapsed} />
                <SidebarItem type="mcpConnector" label="MCP Tool" icon={McpIcon} color="text-cyan-500 border-cyan-200 hover:border-cyan-400" isCollapsed={isCollapsed} />
                <SidebarItem type="httpsNode" label="HTTPS" icon="http" color="text-indigo-500 border-indigo-200 hover:border-indigo-400" isCollapsed={isCollapsed} />
                <SidebarItem type="httpTrigger" label="HTTP Trigger" icon="language" color="text-teal-500 border-teal-200 hover:border-teal-400" isCollapsed={isCollapsed} />
                <SidebarItem type="httpRequest" label="HTTP Request" icon="send" color="text-sky-500 border-sky-200 hover:border-sky-400" isCollapsed={isCollapsed} />
                <SidebarItem type="agentNode" label="Agent" icon="smart_toy" color="text-violet-500 border-violet-200 hover:border-violet-400" isCollapsed={isCollapsed} />
                <SidebarItem type="webhookNode" label="Webhook" icon={WebhookIcon} color="text-orange-500 border-orange-200 hover:border-orange-400" isCollapsed={isCollapsed} />
                <SidebarItem type="memoryNode" label="Memory" icon="memory" color="text-pink-500 border-pink-200 hover:border-pink-400" isCollapsed={isCollapsed} />
            </div>
        </aside>
    );
}
