const manifest = {
  type: "end",
  label: "End",
  async run(node, context = { vars: {}, logs: [] }) {
    const nextContext = {
      ...context,
      vars: {
        ...context.vars,
        status: "FLOW_COMPLETE"
      },
      logs: [
        ...(context.logs || []),
        "Flow completed."
      ]
    };

    return { context: nextContext };
  }
};

export default manifest;
