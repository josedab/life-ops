import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  buildInitialEntryValues,
  EntryFieldsForm,
} from "@/components/capture/entry-form";
import { makeTracker } from "@/test/fixtures";

describe("EntryFieldsForm", () => {
  it("renders field-specific controls and reports changes", async () => {
    const tracker = makeTracker({
      fields: [
        {
          id: "done",
          label: "Completed",
          type: "boolean",
          required: true,
        },
        {
          id: "score",
          label: "Effort",
          type: "rating",
          min: 1,
          max: 5,
          required: false,
        },
      ],
      primaryFieldId: "done",
    });
    const onChange = vi.fn();
    render(
      <EntryFieldsForm
        tracker={tracker}
        values={buildInitialEntryValues(tracker)}
        onChange={onChange}
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: /Completed/ }),
    );
    expect(onChange).toHaveBeenCalledWith("done", false);
    expect(screen.getByRole("slider", { name: "Effort" })).toBeInTheDocument();
  });
});
