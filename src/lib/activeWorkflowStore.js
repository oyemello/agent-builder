// Simple in-memory store for the active workflow
// In a real app, this would be in a database

let activeWorkflow = null;

export const setActiveWorkflow = (workflow) => {
    activeWorkflow = workflow;
};

export const getActiveWorkflow = () => {
    return activeWorkflow;
};

export const clearActiveWorkflow = () => {
    activeWorkflow = null;
};
