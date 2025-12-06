import React, { useState } from 'react';
import { Position } from 'reactflow';
import { BaseNode } from './BaseNode';
import { FaCopy, FaCheck } from 'react-icons/fa';
import { Button } from '@/components/ui/button';

export const OutputNode = ({ id, data, selected }) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        if (data.output) {
            navigator.clipboard.writeText(data.output);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    return (
        <BaseNode
            id={id}
            selected={selected}
            title="Output"
            handles={[{ type: 'target', position: Position.Left, id: 'in' }]}
        >
            <div className="relative w-full min-h-[120px] p-3 text-sm rounded bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 font-mono text-left group">
                <div className="whitespace-pre-wrap break-words">
                    {data.output || <span className="text-slate-400 italic">Waiting for output...</span>}
                </div>

                {data.output && (
                    <Button
                        variant="ghost"
                        size="icon"
                        className="absolute top-2 right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm shadow-sm"
                        onClick={handleCopy}
                        title="Copy to clipboard"
                    >
                        {copied ? <FaCheck size={12} className="text-green-500" /> : <FaCopy size={12} className="text-slate-500" />}
                    </Button>
                )}
            </div>
        </BaseNode>
    );
};
