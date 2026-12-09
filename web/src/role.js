export const ROLE_STORAGE_KEY = "primer-paso-rol";

export function readRole(storage) {
  return storage.getItem(ROLE_STORAGE_KEY) === "hse" ? "hse" : "worker";
}

export function writeRole(storage, role) {
  storage.setItem(ROLE_STORAGE_KEY, role === "hse" ? "hse" : "worker");
}
