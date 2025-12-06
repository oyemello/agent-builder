import React, { useCallback } from 'react';
import { Position } from 'reactflow';
import { BaseNode } from './BaseNode';
import { FaBolt } from 'react-icons/fa';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from '@/components/ui/label';
import useFlowStore from '@/store/flowStore';

export const WebhookNode = ({ id, data, selected }) => {
    const updateNodeData = useFlowStore((state) => state.updateNodeData);

    // Local state for UI toggles
    const [urlType, setUrlType] = React.useState('test'); // 'test' or 'production'
    const [isListening, setIsListening] = React.useState(false);

    const handleListenClick = useCallback(() => {
        setIsListening(true);

        const pathSegment = data.path ? data.path.replace(/^\//, '') : id;
        const pollInterval = setInterval(async () => {
            try {
                const response = await fetch(`/api/webhook-poll/${pathSegment}`);
                if (response.ok) {
                    const result = await response.json();
                    if (result.success && result.data) {
                        clearInterval(pollInterval);
                        setIsListening(false);
                        console.log("[Webhook] Real event received:", result.data);

                        // Update node data with the received payload
                        updateNodeData(id, {
                            lastEvent: result.data,
                            output: result.data // Ensure this is passed to connected nodes
                        });
                    }
                }
            } catch (error) {
                console.error("Polling error:", error);
            }
        }, 1000);

        // Timeout after 60 seconds
        setTimeout(() => {
            clearInterval(pollInterval);
            setIsListening(false);
        }, 60000);
    }, [id, updateNodeData, data.path]);

    const handleChange = useCallback((field, value) => {
        updateNodeData(id, { [field]: value });
    }, [id, updateNodeData]);

    const handleAddOption = (value) => {
        const currentOptions = data.options || {};
        handleChange('options', { ...currentOptions, [value]: true });
    };

    const [baseUrl, setBaseUrl] = React.useState('http://localhost:3000');

    React.useEffect(() => {
        if (typeof window !== 'undefined') {
            setBaseUrl(window.location.origin);
        }
    }, []);

    const pathSegment = data.path ? data.path.replace(/^\//, '') : id;
    const testUrl = `${baseUrl}/api/webhook-test/${pathSegment}`;
    const prodUrl = `${baseUrl}/api/webhook/${pathSegment}`;

    return (
        <BaseNode
            id={id}
            selected={selected}
            title="Webhook"
            handles={[
                { type: 'source', position: Position.Right, id: 'out' }
            ]}
            className="border-orange-200 dark:border-orange-900 min-w-[350px]"
        >
            <div className="flex flex-col gap-4">

                {/* Header with Listen Button */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center text-orange-600 dark:text-orange-400">
                            <FaBolt size={16} />
                        </div>
                        <span className="font-semibold text-sm">Webhook</span>
                    </div>
                    <button
                        onClick={handleListenClick}
                        disabled={isListening}
                        className={`text-[10px] px-3 py-1.5 rounded-full font-semibold transition-all ${isListening
                            ? 'bg-orange-100 text-orange-600 animate-pulse'
                            : 'bg-orange-500 hover:bg-orange-600 text-white shadow-sm'
                            }`}
                    >
                        {isListening ? 'Listening...' : 'Listen for test event'}
                    </button>
                </div>

                {/* Webhook URLs Section */}
                <div className="flex flex-col gap-2">
                    <Label className="text-xs text-orange-600 font-semibold">Webhook URLs</Label>
                    <div className="flex bg-slate-100 dark:bg-slate-900 rounded-md p-1 gap-1">
                        <button
                            className={`flex-1 text-[10px] py-1 rounded-sm transition-colors ${urlType === 'test' ? 'bg-white dark:bg-slate-700 shadow-sm font-semibold' : 'text-slate-500 hover:text-slate-700'}`}
                            onClick={() => setUrlType('test')}
                        >
                            Test URL
                        </button>
                        <button
                            className={`flex-1 text-[10px] py-1 rounded-sm transition-colors ${urlType === 'production' ? 'bg-white dark:bg-slate-700 shadow-sm font-semibold' : 'text-slate-500 hover:text-slate-700'}`}
                            onClick={() => setUrlType('production')}
                        >
                            Production URL
                        </button>
                    </div>
                    <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-900 rounded-md px-2 py-1.5 border border-slate-200 dark:border-slate-800">
                        <span className="text-[10px] font-bold bg-slate-200 dark:bg-slate-700 px-1 rounded text-slate-600">{data.method || 'GET'}</span>
                        <div className="text-[10px] font-mono text-slate-600 truncate flex-1">
                            {urlType === 'test' ? testUrl : prodUrl}
                        </div>
                    </div>
                </div>

                <hr className="border-slate-100 dark:border-slate-800" />

                {/* Method and Path */}
                <div className="grid gap-2">
                    <Label className="text-xs">HTTP Method</Label>
                    <Select
                        value={data.method || 'GET'}
                        onValueChange={(value) => handleChange('method', value)}
                    >
                        <SelectTrigger className="h-8 text-xs font-semibold">
                            <SelectValue placeholder="Method" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="GET">GET</SelectItem>
                            <SelectItem value="POST">POST</SelectItem>
                            <SelectItem value="PUT">PUT</SelectItem>
                            <SelectItem value="DELETE">DELETE</SelectItem>
                            <SelectItem value="PATCH">PATCH</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="grid gap-2">
                    <Label className="text-xs">Path</Label>
                    <Input
                        placeholder="e.g. /my-webhook"
                        className="h-8 text-xs font-mono"
                        value={data.path || ''}
                        onChange={(e) => handleChange('path', e.target.value)}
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
                            <SelectItem value="basic">Basic Auth</SelectItem>
                            <SelectItem value="bearer">Bearer Token</SelectItem>
                            <SelectItem value="header">Header Auth</SelectItem>
                            <SelectItem value="jwt">JWT Auth</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {/* Conditional Auth Fields */}
                {data.authType === 'bearer' && (
                    <div className="grid gap-2 pl-2 border-l-2 border-orange-200">
                        <Label className="text-xs">Bearer Token</Label>
                        <Input
                            type="password"
                            placeholder="sk-..."
                            className="h-8 text-xs font-mono"
                            value={data.authToken || ''}
                            onChange={(e) => handleChange('authToken', e.target.value)}
                        />
                    </div>
                )}

                {/* Respond Mode */}
                <div className="grid gap-2">
                    <Label className="text-xs">Respond</Label>
                    <Select
                        value={data.respondMode || 'immediate'}
                        onValueChange={(value) => handleChange('respondMode', value)}
                    >
                        <SelectTrigger className="h-8 text-xs">
                            <SelectValue placeholder="Response Mode" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="immediate">Immediately</SelectItem>
                            <SelectItem value="lastNode">When Last Node Finishes</SelectItem>
                            <SelectItem value="responseNode">Using 'Respond to Webhook' Node</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {/* Options Section */}
                <div className="grid gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <Label className="text-xs text-slate-500">Options</Label>

                    {/* Render Active Options */}
                    {data.options?.allowedOrigins && (
                        <div className="grid gap-1 pl-2 border-l-2 border-orange-200">
                            <Label className="text-[10px]">Allowed Origins (CORS)</Label>
                            <Input
                                className="h-7 text-xs"
                                placeholder="*"
                                value={data.corsOrigins || ''}
                                onChange={(e) => handleChange('corsOrigins', e.target.value)}
                            />
                        </div>
                    )}

                    {data.options?.responseData && (
                        <div className="grid gap-1 pl-2 border-l-2 border-orange-200">
                            <Label className="text-[10px]">Response Data</Label>
                            <Input
                                className="h-7 text-xs"
                                placeholder="Custom Data Key"
                                value={data.responseDataKey || ''}
                                onChange={(e) => handleChange('responseDataKey', e.target.value)}
                            />
                        </div>
                    )}

                    <Select onValueChange={handleAddOption}>
                        <SelectTrigger className="h-8 text-xs text-slate-500">
                            <SelectValue placeholder="Add option" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="allowedOrigins">Allowed Origins (CORS)</SelectItem>
                            <SelectItem value="responseData">Response Data</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

            </div>
        </BaseNode>
    );
};
