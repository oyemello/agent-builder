const manifest = {
  type: "start",
  label: "Start",
  async run(node, context = { vars: {}, logs: [] }) {
    const now = new Date().toISOString();
    const nextContext = {
      ...context,
      vars: {
        ...context.vars,
        now
      },
      logs: [
        ...(context.logs || []),
        `Flow started at ${now}`
      ]
    };

    return { context: nextContext };
  }
};

export default manifest;
