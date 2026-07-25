import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AppProvider, useApp } from "@/components/app/app-provider";
import { QuickLogDialog } from "@/components/tracker/quick-log-dialog";
import { MemoryWorkspaceRepository } from "@/infrastructure/storage/memory-workspace-repository";
import { makeState } from "@/test/fixtures";

describe("QuickLogDialog", () => {
  it("edits an existing entry without changing its identity", async () => {
    const repository = new MemoryWorkspaceRepository(makeState());
    render(
      <AppProvider
        repository={repository}
        now={() => new Date("2026-07-25T12:00:00.000Z")}
        idFactory={(prefix) => `${prefix}-fixed`}
      >
        <HydratedDialog />
      </AppProvider>,
    );

    await screen.findByRole("heading", { name: "Edit signal" });
    const minutes = screen.getByRole("spinbutton", { name: "Minutes" });
    await userEvent.clear(minutes);
    await userEvent.type(minutes, "90");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(repository.snapshot().entries[0]).toMatchObject({
        id: "entry-a",
        values: { minutes: 90 },
      }),
    );
  });
});

function HydratedDialog() {
  const { hydrated } = useApp();
  return hydrated ? (
    <QuickLogDialog open initialEntryId="entry-a" onClose={vi.fn()} />
  ) : null;
}
