import { describe, expect, it } from "vitest";

import { isWorkspaceLevelQuarantine } from "@/components/app/workspace-actions/use-lifecycle-actions";
import {
  LEGACY_WORKSPACE_KEY,
  WORKSPACE_METADATA_KEY,
} from "@/infrastructure/storage/browser-workspace-repository";

describe("quarantine scope", () => {
  it("resets only whole-workspace sources", () => {
    expect(isWorkspaceLevelQuarantine(WORKSPACE_METADATA_KEY)).toBe(true);
    expect(isWorkspaceLevelQuarantine(LEGACY_WORKSPACE_KEY)).toBe(true);
    expect(
      isWorkspaceLevelQuarantine("indexeddb:entries:broken-entry"),
    ).toBe(false);
  });
});
