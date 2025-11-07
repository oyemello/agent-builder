const manifest = {
  type: "userInput",
  label: "User Input",
  async run(node, context = { vars: {}, logs: [] }) {
    const userText = node?.data?.userText ?? "";
    const nextContext = {
      ...context,
      vars: {
        ...context.vars,
        userText
      },
      logs: [
        ...(context.logs || []),
        "Captured user input."
      ]
    };

    return { context: nextContext };
  }
};

export default manifest;
