export type TransportType = "stdio" | "sse" | "http" | "http-mcp";

export interface SavedMCPNodeConfig {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  config: {
    serverUrl: string;
    transportType: TransportType;
    credentials?: {
      apiKey?: {
        ciphertext: string;
        iv: string;
        salt: string;
      };
      token?: {
        ciphertext: string;
        iv: string;
        salt: string;
      };
    };
    selectedTools: string[];
    timeoutMs: number;
    retryAttempts: number;
  };
  metadata?: {
    tags?: string[];
    isFavorite?: boolean;
  };
  schemaVersion: number;
}
