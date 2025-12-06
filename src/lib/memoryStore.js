// Simple in-memory store for chat history
// In a real app, this would be a database (Redis, Postgres, etc.)

const memoryStore = new Map();

export const getSessionHistory = (sessionId) => {
    return memoryStore.get(sessionId) || [];
};

export const addMessageToSession = (sessionId, message) => {
    const history = getSessionHistory(sessionId);
    history.push(message);
    memoryStore.set(sessionId, history);
};

export const clearSessionHistory = (sessionId) => {
    memoryStore.delete(sessionId);
};
