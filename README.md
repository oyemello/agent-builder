This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Testing with Chat App

This project includes a **Chat App** located in the `Chat` folder, designed to test the **Webhook Node** and **Active Workflow**.

### 1. Run the Agent Builder
Ensure the main Agent Builder app is running (usually on port 3001 if 3000 is busy):
```bash
npm run dev
```

### 2. Run the Chat App
Open a new terminal, navigate to the `Chat` folder, and start the app:
```bash
cd Chat
npm install # if running for the first time
1.  **Run the Server**: `npm run dev`
2.  **Build a Flow**: Drag nodes from the sidebar, connect them, and click "Run" (or use the Chat interface).
3.  **Activate API**: Toggle "Activate" to expose your workflow as a live API endpoint.
