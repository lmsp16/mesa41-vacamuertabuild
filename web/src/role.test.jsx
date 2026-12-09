import { describe, expect, it } from "vitest";
import { ROLE_STORAGE_KEY, readRole, writeRole } from "./role.js";

function memoryStorage() {
  const data = new Map();
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, value);
    },
    keys() {
      return [...data.keys()];
    },
  };
}

describe("rol", () => {
  it("guarda solo el rol y arranca como operario", () => {
    const storage = memoryStorage();
    expect(readRole(storage)).toBe("worker");
    writeRole(storage, "hse");
    expect(readRole(storage)).toBe("hse");
    expect(storage.keys()).toEqual([ROLE_STORAGE_KEY]);
    writeRole(storage, "worker");
    expect(readRole(storage)).toBe("worker");
  });
});
