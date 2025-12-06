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
npm run dev
```
The Chat App will typically start on `http://localhost:5173`.

### 3. Connect and Test
1.  **Build a Workflow**: In the Agent Builder, create a workflow starting with a **Webhook Node**.
2.  **Activate Workflow**: Toggle the **"Active"** switch in the top header to **ON**.
3.  **Configure Chat App**:
    *   Open the Chat App in your browser.
    *   Ensure the **Webhook URL** matches your Webhook Node's Production URL (e.g., `http://localhost:3001/api/webhook/my-test`).
4.  **Chat**: Send a message! The Chat App will send the message to the Agent Builder, which will execute the active workflow and return the response.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
