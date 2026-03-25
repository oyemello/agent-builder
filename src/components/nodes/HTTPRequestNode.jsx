import React, { useCallback } from 'react';
import { Position } from 'reactflow';
import { BaseNode } from './BaseNode';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import useFlowStore from '@/store/flowStore';

export const HTTPRequestNode = ({ id, data, selected }) => {
    const updateNodeData = useFlowStore((state) => state.updateNodeData);

    const handleChange = useCallback((field, value) => {
        updateNodeData(id, { [field]: value });
    }, [id, updateNodeData]);

    return (
        <BaseNode
            id={id}
            selected={selected}
            title="HTTP Node"
            handles={[
                { type: 'target', position: Position.Left, id: 'in' },
                { type: 'source', position: Position.Right, id: 'out' },
            ]}
            className="border-sky-200 dark:border-sky-900 min-w-[350px]"
        >
            <div className="flex flex-col gap-3">

                {/* Method & URL */}
                <div className="flex gap-2">
                    <Select
                        value={data.method || 'GET'}
                        onValueChange={(value) => handleChange('method', value)}
                    >
                        <SelectTrigger className="w-[110px] h-8 text-xs font-semibold">
                            <SelectValue placeholder="Request" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="GET">GET</SelectItem>
                            <SelectItem value="POST">POST</SelectItem>
                            <SelectItem value="PUT">PUT</SelectItem>
                            <SelectItem value="DELETE">DELETE</SelectItem>
                            <SelectItem value="PATCH">PATCH</SelectItem>
                        </SelectContent>
                    </Select>
                    <Input
                        placeholder="http://api.example.com/resource"
                        className="h-8 text-xs font-mono flex-1"
                        value={data.url || ''}
                        onChange={(e) => handleChange('url', e.target.value)}
                    />
                </div>

                {/* Query Parameters */}
                <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                        <Label className="text-xs font-medium">Query Parameters</Label>
                        <Switch
                            checked={data.sendQuery || false}
                            onCheckedChange={(val) => handleChange('sendQuery', val)}
                            className="scale-75"
                        />
                    </div>
                    {data.sendQuery && (
                        <Textarea
                            placeholder='{ "key": "value" }'
                            className="font-mono text-xs min-h-[80px]"
                            value={data.queryParams || ''}
                            onChange={(e) => handleChange('queryParams', e.target.value)}
                        />
                    )}
                </div>

                {/* Headers */}
                <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                        <Label className="text-xs font-medium">Headers</Label>
                        <Switch
                            checked={data.sendHeaders || false}
                            onCheckedChange={(val) => handleChange('sendHeaders', val)}
                            className="scale-75"
                        />
                    </div>
                    {data.sendHeaders && (
                        <Textarea
                            placeholder='{ "Authorization": "Bearer token" }'
                            className="font-mono text-xs min-h-[80px]"
                            value={data.headersJson || ''}
                            onChange={(e) => handleChange('headersJson', e.target.value)}
                        />
                    )}
                </div>

                {/* Body */}
                <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                        <Label className="text-xs font-medium">Body</Label>
                        <Switch
                            checked={data.sendBody || false}
                            onCheckedChange={(val) => handleChange('sendBody', val)}
                            className="scale-75"
                        />
                    </div>
                    {data.sendBody && (
                        <Textarea
                            placeholder='{ "key": "value" }'
                            className="font-mono text-xs min-h-[80px]"
                            value={data.bodyJson || ''}
                            onChange={(e) => handleChange('bodyJson', e.target.value)}
                        />
                    )}
                </div>

            </div>
        </BaseNode>
    );
};
