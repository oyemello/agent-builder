import React, { useCallback } from 'react';
import { Position } from 'reactflow';
import { BaseNode } from './BaseNode';
import { MaterialIcon } from '../CustomIcons';
import useFlowStore from '@/store/flowStore';

export const FilePromptNode = ({ id, data, selected }) => {
    const updateNodeData = useFlowStore((state) => state.updateNodeData);

    const handleFileUpload = useCallback((evt) => {
        const file = evt.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const text = e.target?.result;
                updateNodeData(id, { fileName: file.name, content: text });
            };
            reader.readAsText(file);
        }
    }, [id, updateNodeData]);

    return (
        <BaseNode
            id={id}
            selected={selected}
            title="System Prompt File"
            handles={[{ type: 'source', position: Position.Bottom, id: 'out' }]}
            className="border-orange-200 dark:border-orange-900"
        >
            <div className="flex flex-col items-center gap-2">
                <label className="nodrag cursor-pointer flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        {data.fileName ? (
                            <>
                                <MaterialIcon name="description" className="text-[32px] mb-2 text-orange-500" />
                                <p className="text-xs text-slate-500 truncate max-w-[120px]">{data.fileName}</p>
                            </>
                        ) : (
                            <>
                                <MaterialIcon name="upload_file" className="text-[32px] mb-2 text-slate-400" />
                                <p className="text-xs text-slate-500">Upload your file</p>
                            </>
                        )}
                    </div>
                    <input type="file" className="hidden" accept=".txt" onChange={handleFileUpload} />
                </label>
            </div>
        </BaseNode>
    );
};
