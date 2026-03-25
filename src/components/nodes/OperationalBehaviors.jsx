import React, { useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const SectionLabel = ({ children }) => (
    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide pt-1">
        {children}
    </div>
);

const Field = ({ label, placeholder, value, onChange }) => (
    <div className="flex flex-col gap-1">
        <Label className="text-xs font-medium text-slate-600 dark:text-slate-400">{label}</Label>
        <Input
            placeholder={placeholder || 'Type your message here.'}
            className="h-8 text-xs"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
        />
    </div>
);

export const OperationalBehaviors = ({ data = {}, onChange }) => {
    const handleChange = useCallback((field, value) => {
        onChange?.({ ...data, [field]: value });
    }, [data, onChange]);

    return (
        <div className="rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md shadow-lg overflow-hidden w-full">

            {/* Header */}
            <div className="bg-slate-900 dark:bg-slate-950 px-4 py-2">
                <span className="text-sm font-semibold text-white">operationalBehaviors</span>
            </div>

            {/* Content */}
            <div className="p-4 flex flex-col gap-4">

                {/* defaults */}
                <SectionLabel>defaults</SectionLabel>
                <div className="grid grid-cols-2 gap-3">
                    <Field
                        label="timeoutsMs"
                        value={data.timeoutsMs}
                        onChange={(v) => handleChange('timeoutsMs', v)}
                    />
                    <Field
                        label="successStatusCodes"
                        value={data.successStatusCodes}
                        onChange={(v) => handleChange('successStatusCodes', v)}
                    />
                </div>

                {/* retry */}
                <SectionLabel>retry</SectionLabel>
                <div className="flex flex-col gap-3">
                    <div className="grid grid-cols-2 gap-3">
                        <Field
                            label="policy"
                            value={data.retryPolicy}
                            onChange={(v) => handleChange('retryPolicy', v)}
                        />
                        <Field
                            label="maxAttempts"
                            value={data.maxAttempts}
                            onChange={(v) => handleChange('maxAttempts', v)}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <Field
                            label="initialBackOffMs"
                            value={data.initialBackOffMs}
                            onChange={(v) => handleChange('initialBackOffMs', v)}
                        />
                        <Field
                            label="jitter"
                            value={data.jitter}
                            onChange={(v) => handleChange('jitter', v)}
                        />
                    </div>
                    <Field
                        label="retryOnStatus"
                        value={data.retryOnStatus}
                        onChange={(v) => handleChange('retryOnStatus', v)}
                    />
                    <Field
                        label="retryOnTimeouts"
                        value={data.retryOnTimeouts}
                        onChange={(v) => handleChange('retryOnTimeouts', v)}
                    />
                </div>

                {/* circuitBreaker */}
                <SectionLabel>circuitBreaker</SectionLabel>
                <Field
                    label="enabled"
                    value={data.circuitBreakerEnabled}
                    onChange={(v) => handleChange('circuitBreakerEnabled', v)}
                />

            </div>
        </div>
    );
};
