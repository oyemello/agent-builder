import React, { useCallback } from 'react';
import { Position } from 'reactflow';
import { BaseNode } from './BaseNode';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import useFlowStore from '@/store/flowStore';

const ROW_TOPS = ['30%', '57%', '84%'];

export const AgentNode = ({ id, data, selected }) => {
    const updateNodeData = useFlowStore((state) => state.updateNodeData);

    const handleChange = useCallback((field, value) => {
        updateNodeData(id, { [field]: value });
    }, [id, updateNodeData]);

    const handles = [
        // Left inputs — vertically aligned with each row
        { type: 'target', position: Position.Left,  id: 'userPrompt',   style: { top: ROW_TOPS[0] } },
        { type: 'target', position: Position.Left,  id: 'llmResponse',  style: { top: ROW_TOPS[1] } },
        { type: 'target', position: Position.Left,  id: 'toolResponse', style: { top: ROW_TOPS[2] } },
        // Right outputs — vertically aligned with each row
        { type: 'source', position: Position.Right, id: 'response',     style: { top: ROW_TOPS[0] } },
        { type: 'source', position: Position.Right, id: 'llmRequest',   style: { top: ROW_TOPS[1] } },
        { type: 'source', position: Position.Right, id: 'toolRequest',  style: { top: ROW_TOPS[2] } },
    ];

    return (
        <BaseNode
            id={id}
            selected={selected}
            title="agent"
            handles={handles}
            handleClassName="bg-violet-300 dark:bg-violet-700"
            className="border-violet-200 dark:border-violet-900 min-w-[500px]"
        >
            <div className="grid grid-cols-2 gap-x-6 gap-y-4">

                {/* Row 1 */}
                <div className="flex flex-col gap-1">
                    <Label className="text-xs font-medium text-slate-600 dark:text-slate-400">userPrompt</Label>
                    <Input
                        placeholder="Type your message here."
                        className="h-8 text-xs"
                        value={data.userPrompt || ''}
                        onChange={(e) => handleChange('userPrompt', e.target.value)}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <Label className="text-xs font-medium text-slate-600 dark:text-slate-400">response</Label>
                    <Input
                        placeholder="Type your message here."
                        className="h-8 text-xs"
                        value={data.response || ''}
                        onChange={(e) => handleChange('response', e.target.value)}
                    />
                </div>

                {/* Row 2 */}
                <div className="flex flex-col gap-1">
                    <Label className="text-xs font-medium text-slate-600 dark:text-slate-400">llmResponse</Label>
                    <Input
                        placeholder="Type your message here."
                        className="h-8 text-xs"
                        value={data.llmResponse || ''}
                        onChange={(e) => handleChange('llmResponse', e.target.value)}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <Label className="text-xs font-medium text-slate-600 dark:text-slate-400">llmRequest</Label>
                    <Input
                        placeholder="Type your message here."
                        className="h-8 text-xs"
                        value={data.llmRequest || ''}
                        onChange={(e) => handleChange('llmRequest', e.target.value)}
                    />
                </div>

                {/* Row 3 */}
                <div className="flex flex-col gap-1">
                    <Label className="text-xs font-medium text-slate-600 dark:text-slate-400">toolResponse</Label>
                    <Input
                        placeholder="Type your message here."
                        className="h-8 text-xs"
                        value={data.toolResponse || ''}
                        onChange={(e) => handleChange('toolResponse', e.target.value)}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <Label className="text-xs font-medium text-slate-600 dark:text-slate-400">toolRequest</Label>
                    <Input
                        placeholder="Type your message here."
                        className="h-8 text-xs"
                        value={data.toolRequest || ''}
                        onChange={(e) => handleChange('toolRequest', e.target.value)}
                    />
                </div>

            </div>
        </BaseNode>
    );
};
