import apiClient from "@/lib/api/api-base";
import {
  zApiKeys,
  zHintsImported,
  zKeySaved,
  type ApiKeys,
  type HintsImported,
  type KeySaved,
} from "@/lib/api/types";

export async function getKeys(): Promise<ApiKeys> {
  const res = await apiClient.get("/api/settings/keys");
  return zApiKeys.parse(res.data);
}

export async function setKey(key: string, value: string): Promise<KeySaved> {
  const res = await apiClient.put("/api/settings/keys", { key, value });
  return zKeySaved.parse(res.data);
}

export async function importHints(file: File): Promise<HintsImported> {
  const form = new FormData();
  form.append("file", file);
  const res = await apiClient.post("/api/settings/hints/import", form);
  return zHintsImported.parse(res.data);
}
