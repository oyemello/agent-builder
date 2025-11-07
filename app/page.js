"use client";

import Link from "next/link";

export default function HomePage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: "16px"
      }}
    >
      <h1>AI Agent Builder Prototype</h1>
      <p>Head to the canvas to design and run the sample flow.</p>
      <Link
        href="/flow"
        style={{
          padding: "10px 18px",
          borderRadius: "6px",
          background: "#2563eb",
          color: "#ffffff",
          fontWeight: 600
        }}
      >
        Open Flow Builder
      </Link>
    </main>
  );
}
