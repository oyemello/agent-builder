"use client";

import { useCallback, useMemo, useState } from "react";
import {
  listConfigs,
  saveConfig,
  deleteConfig,
  loadConfig,
  importConfigs,
  exportConfigs
} from "../../lib/mcp/storage.js";

/**
 * Lightweight client-side state manager around MCP storage helpers.
 */
export function useMcpConfigLibrary() {
  const [items, setItems] = useState(() => listConfigs());
  const [searchTerm, setSearchTerm] = useState("");

  const refresh = useCallback(() => {
    setItems(listConfigs());
  }, []);

  const handleSave = useCallback((record) => {
    saveConfig(record);
    setItems(listConfigs());
  }, []);

  const handleDelete = useCallback((id) => {
    deleteConfig(id);
    setItems(listConfigs());
  }, []);

  const handleImport = useCallback((records) => {
    importConfigs(records);
    setItems(listConfigs());
  }, []);

  const handleExport = useCallback(() => exportConfigs(), []);

  const filtered = useMemo(() => {
    if (!searchTerm) return items;
    const needle = searchTerm.toLowerCase();
    return items.filter((item) => {
      const text = `${item.name} ${item.description || ""} ${
        item.metadata?.tags?.join(" ") || ""
      }`;
      return text.toLowerCase().includes(needle);
    });
  }, [items, searchTerm]);

  return {
    items,
    filtered,
    searchTerm,
    setSearchTerm,
    refresh,
    handleSave,
    handleDelete,
    handleImport,
    handleExport,
    loadConfig
  };
}
