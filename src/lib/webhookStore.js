// Simple in-memory store for prototype webhook testing
// In a production app, use Redis or a database
global.webhookStore = global.webhookStore || {};

export const saveWebhookData = (id, data) => {
    global.webhookStore[id] = data;
};

export const getWebhookData = (id) => {
    const data = global.webhookStore[id];
    if (data) {
        delete global.webhookStore[id]; // Consume the event
    }
    return data;
};
