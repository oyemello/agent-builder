const manifest = {
  type: "output",
  label: "Output",
  async run(node, context = { vars: {}, logs: [] }) {
    const aiOutput = context?.vars?.aiOutput ?? "";
    const nextContext = {
      ...context,
      logs: [
        ...(context.logs || []),
        "Output node captured AI result."
      ]
    };

    return {
      context: nextContext,
      result: {
        output: aiOutput
      }
    };
  }
};

export default manifest;
