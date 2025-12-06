import React, { useCallback } from 'react';
import { Position } from 'reactflow';
import { BaseNode } from './BaseNode';
import { FaPlug } from 'react-icons/fa';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import useFlowStore from '@/store/flowStore';

export const MCPConnectorNode = ({ id, data, selected }) => {
    const updateNodeData = useFlowStore((state) => state.updateNodeData);

    const handleChange = useCallback((field, value) => {
        updateNodeData(id, { [field]: value });
    }, [id, updateNodeData]);

    return (
        <BaseNode
            id={id}
            selected={selected}
            title="MCP Connector"
            handles={[
                { type: 'target', position: Position.Top, id: 'in' }
            ]}
            className="border-pink-200 dark:border-pink-900 min-w-[300px]"
        >
            <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3 mb-1">
                    <div className="w-8 h-8 rounded-full bg-pink-100 dark:bg-pink-900/30 flex items-center justify-center text-pink-600 dark:text-pink-400">
                        <FaPlug size={16} />
                    </div>
                    <div className="text-xs text-slate-500">Connect to MCP Server</div>
                </div>

                {/* SSE Endpoint */}
                <div className="grid gap-2">
                    <Label htmlFor={`sse-${id}`} className="text-xs">SSE Endpoint</Label>
                    <Input
                        id={`sse-${id}`}
                        placeholder="http://localhost:3000/sse"
                        className="h-8 text-xs font-mono"
                        value={data.sseEndpoint || ''}
                        onChange={(e) => handleChange('sseEndpoint', e.target.value)}
                    />
                </div>

                {/* Authentication */}
                <div className="grid gap-2">
                    <Label className="text-xs">Authentication</Label>
                    <Select
                        value={data.authType || 'none'}
                        onValueChange={(value) => handleChange('authType', value)}
                    >
                        <SelectTrigger className="h-8 text-xs">
                            <SelectValue placeholder="Select Auth Type" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="none">None</SelectItem>
                            <SelectItem value="bearer">Bearer Token</SelectItem>
                            <SelectItem value="header">Generic Header</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {/* Conditional Auth Fields */}
                {data.authType === 'bearer' && (
                    <div className="grid gap-2 pl-2 border-l-2 border-pink-100 dark:border-pink-900">
                        <Label htmlFor={`token-${id}`} className="text-xs">Bearer Token</Label>
                        <Input
                            id={`token-${id}`}
                            type="password"
                            placeholder="sk-..."
                            className="h-8 text-xs font-mono"
                            value={data.authToken || ''}
                            onChange={(e) => handleChange('authToken', e.target.value)}
                        />
                    </div>
                )}

                {data.authType === 'header' && (
                    <div className="grid gap-2 pl-2 border-l-2 border-pink-100 dark:border-pink-900">
                        <Label htmlFor={`header-name-${id}`} className="text-xs">Header Name</Label>
                        <Input
                            id={`header-name-${id}`}
                            placeholder="X-Custom-Auth"
                            className="h-8 text-xs font-mono"
                            value={data.authHeaderName || ''}
                            onChange={(e) => handleChange('authHeaderName', e.target.value)}
                        />
                        <Label htmlFor={`header-value-${id}`} className="text-xs">Header Value</Label>
                        <Input
                            id={`header-value-${id}`}
                            type="password"
                            placeholder="secret-value"
                            className="h-8 text-xs font-mono"
                            value={data.authHeaderValue || ''}
                            onChange={(e) => handleChange('authHeaderValue', e.target.value)}
                        />
                    </div>
                )}

                {/* Tools Configuration */}
                <div className="grid gap-2">
                    <Label className="text-xs">Tools to Include</Label>
                    <Select
                        value={data.toolSelection || 'all'}
                        onValueChange={(value) => handleChange('toolSelection', value)}
                    >
                        <SelectTrigger className="h-8 text-xs">
                            <SelectValue placeholder="Select Tools" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Tools</SelectItem>
                            <SelectItem value="selected">Selected Tools</SelectItem>
                            <SelectItem value="exclude">All Except...</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {/* Conditional Tool Fields */}
                {(data.toolSelection === 'selected' || data.toolSelection === 'exclude') && (
                    <div className="grid gap-2 pl-2 border-l-2 border-pink-100 dark:border-pink-900">
                        <Label htmlFor={`tools-${id}`} className="text-xs">
                            {data.toolSelection === 'selected' ? 'Include Tools' : 'Exclude Tools'} (comma separated)
                        </Label>
                        <Textarea
                            id={`tools-${id}`}
                            placeholder="tool_a, tool_b"
                            className="min-h-[60px] text-xs font-mono"
                            value={data.toolList || ''}
                            onChange={(e) => handleChange('toolList', e.target.value)}
                        />
                    </div>
                )}
            </div>
        </BaseNode>
    );
};
