import React from 'react';
import { Position } from 'reactflow';
import { BaseNode } from './BaseNode';
import { FaPlay } from 'react-icons/fa';

export const StartNode = ({ id, selected }) => {
    return (
        <BaseNode
            id={id}
            selected={selected}
            title="Start"
            handles={[{ type: 'source', position: Position.Right, id: 'out' }]}
            className="border-green-200 dark:border-green-900"
        >
            <div className="flex items-center justify-center p-2">
                <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400">
                    <FaPlay size={16} />
                </div>
            </div>
        </BaseNode>
    );
};
