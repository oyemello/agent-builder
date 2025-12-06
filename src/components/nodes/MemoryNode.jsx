import React, { useCallback } from 'react';
import { Position, Handle } from 'reactflow';
import { BaseNode } from './BaseNode';
import { MaterialIcon } from '@/components/CustomIcons';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import useFlowStore from '@/store/flowStore';

export const MemoryNode = ({ id, data, selected }) => {
    const updateNodeData = useFlowStore((state) => state.updateNodeData);

    const handleChange = useCallback((field, value) => {
        updateNodeData(id, { [field]: value });
    }, [id, updateNodeData]);

    return (
        <BaseNode
            id={id}
            selected={selected}
            title="Memory"
            handles={[
                { type: 'target', position: Position.Top, id: 'in' }
            ]}
            className="border-pink-200 dark:border-pink-900 min-w-[200px]"
        >
            <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-pink-100 dark:bg-pink-900/30 flex items-center justify-center text-pink-600 dark:text-pink-400">
                        <MaterialIcon name="memory" className="text-[24px]" />
                    </div>
                    <div className="flex-1">
                        <div className="text-sm font-medium">Chat Memory</div>
                        <div className="text-xs text-slate-500">Stores conversation history</div>
                    </div>
                </div>

                <div className="grid gap-2">
                    <Label className="text-xs">Session Key</Label>
                    <Input
                        placeholder="sessionId"
                        className="h-8 text-xs font-mono"
                        value={data.sessionKey || 'sessionId'}
                        onChange={(e) => handleChange('sessionKey', e.target.value)}
                    />
                </div>
            </div>
        </BaseNode >
    );
};
