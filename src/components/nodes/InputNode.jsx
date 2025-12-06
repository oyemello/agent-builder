import React, { useCallback } from 'react';
import { Position } from 'reactflow';
import { BaseNode } from './BaseNode';
import useFlowStore from '@/store/flowStore';
import { Textarea } from '@/components/ui/textarea';

export const InputNode = ({ id, data, selected }) => {
    const updateNodeData = useFlowStore((state) => state.updateNodeData);

    const handleChange = useCallback((evt) => {
        updateNodeData(id, { value: evt.target.value });
    }, [id, updateNodeData]);

    return (
        <BaseNode
            id={id}
            selected={selected}
            title="User Input"
            handles={[
                { type: 'source', position: Position.Right, id: 'out' }
            ]}
        >
            <Textarea
                className="nodrag w-full min-h-[120px] resize-y"
                placeholder="Enter your prompt here..."
                value={data.value || ''}
                onChange={handleChange}
            />
        </BaseNode>
    );
};
