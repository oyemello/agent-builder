import React, { useCallback, useState } from 'react';
import { Position } from 'reactflow';
import { BaseNode } from './BaseNode';
import { FaGlobe, FaChevronDown, FaChevronRight } from 'react-icons/fa';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { KeyValueList } from '@/components/ui/KeyValueList';
import useFlowStore from '@/store/flowStore';
import clsx from 'clsx';

const Section = ({ title, children, isEnabled, onEnableChange }) => (
    <div className="border rounded-md border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-900/50">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 flex-1">
                {isEnabled ? <FaChevronDown size={10} /> : <FaChevronRight size={10} />}
                {title}
            </div>
            {onEnableChange && (
                <Switch
                    checked={isEnabled}
                    onCheckedChange={onEnableChange}
                    className="scale-75"
                />
            )}
        </div>
        {isEnabled && (
            <div className="p-2 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
                {children}
            </div>
        )}
    </div>
);

export const HTTPSNode = ({ id, data, selected }) => {
    const updateNodeData = useFlowStore((state) => state.updateNodeData);

    const handleChange = useCallback((field, value) => {
        updateNodeData(id, { [field]: value });
    }, [id, updateNodeData]);

    const handleNestedChange = useCallback((parent, field, value) => {
        const current = data[parent] || {};
        updateNodeData(id, {
            [parent]: { ...current, [field]: value }
        });
    }, [id, data, updateNodeData]);

    return (
        <BaseNode
            id={id}
            selected={selected}
            title="HTTPS Request"
            handles={[
                { type: 'target', position: Position.Top, id: 'in' }
            ]}
            className="border-indigo-200 dark:border-indigo-900 min-w-[350px]"
        >
            <div className="flex flex-col gap-3">
                {/* Method & URL */}
                <div className="flex gap-2">
                    <Select
                        value={data.method || 'GET'}
                        onValueChange={(value) => handleChange('method', value)}
                    >
                        <SelectTrigger className="w-[100px] h-8 text-xs font-semibold">
                            <SelectValue placeholder="Method" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="GET">GET</SelectItem>
                            <SelectItem value="POST">POST</SelectItem>
                            <SelectItem value="PUT">PUT</SelectItem>
                            <SelectItem value="DELETE">DELETE</SelectItem>
                            <SelectItem value="PATCH">PATCH</SelectItem>
                            <SelectItem value="HEAD">HEAD</SelectItem>
                            <SelectItem value="OPTIONS">OPTIONS</SelectItem>
                        </SelectContent>
                    </Select>
                    <Input
                        placeholder="https://api.example.com/v1/resource"
                        className="h-8 text-xs font-mono flex-1"
                        value={data.url || ''}
                        onChange={(e) => handleChange('url', e.target.value)}
                    />
                </div>

                {/* Query Parameters */}
                <Section
                    title="Query Parameters"
                    isEnabled={data.sendQuery}
                    onEnableChange={(val) => handleChange('sendQuery', val)}
                >
                    <div className="flex flex-col gap-2">
                        <div className="flex justify-end">
                            <button
                                className="text-[10px] text-indigo-500 hover:underline"
                                onClick={() => handleNestedChange('queryParameters', 'mode', data.queryParameters?.mode === 'json' ? 'fields' : 'json')}
                            >
                                Switch to {data.queryParameters?.mode === 'json' ? 'Fields' : 'JSON'}
                            </button>
                        </div>
                        {data.queryParameters?.mode === 'json' ? (
                            <Textarea
                                placeholder='{ "key": "value" }'
                                className="font-mono text-xs min-h-[100px]"
                                value={data.queryParameters?.json || ''}
                                onChange={(e) => handleNestedChange('queryParameters', 'json', e.target.value)}
                            />
                        ) : (
                            <KeyValueList
                                items={data.queryParameters?.fields || []}
                                onChange={(items) => handleNestedChange('queryParameters', 'fields', items)}
                                title="Parameters"
                            />
                        )}
                    </div>
                </Section>

                {/* Headers */}
                <Section
                    title="Headers"
                    isEnabled={data.sendHeaders}
                    onEnableChange={(val) => handleChange('sendHeaders', val)}
                >
                    <div className="flex flex-col gap-2">
                        <div className="flex justify-end">
                            <button
                                className="text-[10px] text-indigo-500 hover:underline"
                                onClick={() => handleNestedChange('headers', 'mode', data.headers?.mode === 'json' ? 'fields' : 'json')}
                            >
                                Switch to {data.headers?.mode === 'json' ? 'Fields' : 'JSON'}
                            </button>
                        </div>
                        {data.headers?.mode === 'json' ? (
                            <Textarea
                                placeholder='{ "Authorization": "Bearer token" }'
                                className="font-mono text-xs min-h-[100px]"
                                value={data.headers?.json || ''}
                                onChange={(e) => handleNestedChange('headers', 'json', e.target.value)}
                            />
                        ) : (
                            <KeyValueList
                                items={data.headers?.fields || []}
                                onChange={(items) => handleNestedChange('headers', 'fields', items)}
                                title="Header Fields"
                            />
                        )}
                    </div>
                </Section>

                {/* Body */}
                <Section
                    title="Body"
                    isEnabled={data.sendBody}
                    onEnableChange={(val) => handleChange('sendBody', val)}
                >
                    <div className="flex flex-col gap-2">
                        <Select
                            value={data.bodyContentType || 'json'}
                            onValueChange={(value) => handleChange('bodyContentType', value)}
                        >
                            <SelectTrigger className="h-7 text-xs w-full mb-2">
                                <SelectValue placeholder="Content Type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="json">JSON</SelectItem>
                                <SelectItem value="form-data">Form-Data</SelectItem>
                                <SelectItem value="form-urlencoded">Form URLencoded</SelectItem>
                                <SelectItem value="raw">Raw</SelectItem>
                            </SelectContent>
                        </Select>

                        {data.bodyContentType === 'raw' || data.bodyContentType === 'json' ? (
                            <Textarea
                                placeholder={data.bodyContentType === 'json' ? '{ "key": "value" }' : 'Raw content'}
                                className="font-mono text-xs min-h-[120px]"
                                value={data.body?.json || ''}
                                onChange={(e) => handleNestedChange('body', 'json', e.target.value)}
                            />
                        ) : (
                            <KeyValueList
                                items={data.body?.fields || []}
                                onChange={(items) => handleNestedChange('body', 'fields', items)}
                                title="Body Fields"
                            />
                        )}
                    </div>
                </Section>
            </div>
        </BaseNode>
    );
};
