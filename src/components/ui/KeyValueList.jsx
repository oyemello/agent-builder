import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { FaTrash, FaPlus } from 'react-icons/fa';

export const KeyValueList = ({ items = [], onChange, title, addButtonText = "Add Parameter" }) => {
    const handleAdd = () => {
        onChange([...items, { key: '', value: '', active: true }]);
    };

    const handleRemove = (index) => {
        const newItems = items.filter((_, i) => i !== index);
        onChange(newItems);
    };

    const handleChange = (index, field, value) => {
        const newItems = [...items];
        newItems[index] = { ...newItems[index], [field]: value };
        onChange(newItems);
    };

    return (
        <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{title}</span>
            </div>

            <div className="flex flex-col gap-2">
                {items.map((item, index) => (
                    <div key={index} className="flex gap-2 items-center">
                        <Input
                            placeholder="Key"
                            className="h-7 text-xs font-mono flex-1"
                            value={item.key}
                            onChange={(e) => handleChange(index, 'key', e.target.value)}
                        />
                        <Input
                            placeholder="Value"
                            className="h-7 text-xs font-mono flex-1"
                            value={item.value}
                            onChange={(e) => handleChange(index, 'value', e.target.value)}
                        />
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-slate-400 hover:text-red-500"
                            onClick={() => handleRemove(index)}
                        >
                            <FaTrash size={12} />
                        </Button>
                    </div>
                ))}
            </div>

            <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs w-full border-dashed text-slate-500 hover:text-slate-700"
                onClick={handleAdd}
            >
                <FaPlus size={10} className="mr-2" />
                {addButtonText}
            </Button>
        </div>
    );
};
