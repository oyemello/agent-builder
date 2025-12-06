import React from 'react';
import { Handle } from 'reactflow';
import clsx from 'clsx';
import useFlowStore from '@/store/flowStore';

export const BaseNode = ({ id, selected, children, className, title, handles = [], handleClassName = 'bg-slate-200 dark:bg-slate-700' }) => {
    const activeNodeId = useFlowStore((state) => state.activeNodeId);
    const isActive = activeNodeId === id;

    return (
        <div
            className={clsx(
                'relative min-w-[300px] w-fit h-fit transition-all duration-300 group',
                isActive && 'scale-105',
                className
            )}
        >
            {/* Background Layer (Visual Card) */}
            <div
                className={clsx(
                    'absolute inset-0 rounded-xl border-2 bg-white/80 backdrop-blur-md shadow-lg transition-all duration-300 dark:bg-slate-900/80',
                    selected ? 'border-blue-500 shadow-blue-500/20' : 'border-slate-200 dark:border-slate-700',
                    isActive && 'ring-4 ring-green-500/50 border-green-500 shadow-green-500/40'
                )}
            />

            {/* Content Layer */}
            <div className="relative z-10">
                {/* Header */}
                <div className="flex items-center gap-2 px-4 py-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="font-semibold text-sm text-slate-700 dark:text-slate-200">{title}</span>
                </div>

                {/* Content */}
                <div className="p-4">
                    {children}
                </div>
            </div>

            {/* Handles Layer */}
            {handles.map(({ style, className, ...rest }) => (
                <Handle
                    key={rest.id}
                    style={{ width: 14, height: 14, opacity: 1, border: 0, zIndex: -1, ...style }}
                    className={clsx(
                        'transition-all',
                        handleClassName,
                        className
                    )}
                    {...rest}
                />
            ))}
        </div>
    );
};
