import { describe, expect, it } from "vitest";

import { WIDGET_DEFINITIONS, WIDGET_REGISTRY } from "@/components/dashboard/widget-registry";
import { widgetLayoutSchema, widgetTypeSchema } from "@/lib/domain";

const ALL_WIDGET_TYPES = widgetTypeSchema.options;
const REQUIREMENTS = ["required", "optional", "none"];

describe("widget registry completeness", () => {
  it("has exactly one registry definition per WidgetType", () => {
    const registryTypes = Object.keys(WIDGET_REGISTRY).toSorted();
    expect(registryTypes).toEqual([...ALL_WIDGET_TYPES].toSorted());
    expect(new Set(registryTypes).size).toBe(ALL_WIDGET_TYPES.length);
  });

  it("keys each entry under its own widget type", () => {
    for (const type of ALL_WIDGET_TYPES) {
      expect(WIDGET_REGISTRY[type].type).toBe(type);
    }
  });

  it("exposes exactly one renderer per widget type", () => {
    for (const type of ALL_WIDGET_TYPES) {
      expect(typeof WIDGET_REGISTRY[type].Renderer).toBe("function");
    }
    const renderers = new Set(
      ALL_WIDGET_TYPES.map((type) => WIDGET_REGISTRY[type].Renderer),
    );
    expect(renderers.size).toBe(ALL_WIDGET_TYPES.length);
  });

  it("defines non-empty label, description, and icon metadata", () => {
    for (const type of ALL_WIDGET_TYPES) {
      const definition = WIDGET_REGISTRY[type];
      expect(definition.label.trim().length).toBeGreaterThan(0);
      expect(definition.description.trim().length).toBeGreaterThan(0);
      expect(definition.icon).toBeTruthy();
    }
  });

  it("provides default sizes that satisfy the widget layout schema", () => {
    for (const type of ALL_WIDGET_TYPES) {
      const { defaultSize } = WIDGET_REGISTRY[type];
      const result = widgetLayoutSchema.safeParse({
        x: 0,
        y: 0,
        w: defaultSize.w,
        h: defaultSize.h,
      });
      expect(result.success).toBe(true);
    }
  });

  it("uses valid tracker and secondary tracker requirement values", () => {
    for (const type of ALL_WIDGET_TYPES) {
      const definition = WIDGET_REGISTRY[type];
      expect(REQUIREMENTS).toContain(definition.tracker);
      expect(REQUIREMENTS).toContain(definition.secondaryTracker);
    }
  });

  it("only shows a secondary field picker when a secondary tracker is used", () => {
    for (const type of ALL_WIDGET_TYPES) {
      const definition = WIDGET_REGISTRY[type];
      if (definition.secondaryField) {
        expect(definition.secondaryTracker).not.toBe("none");
      }
    }
  });

  it("marks note as the only widget type without tracker requirements", () => {
    const noTrackerTypes = ALL_WIDGET_TYPES.filter(
      (type) => WIDGET_REGISTRY[type].tracker === "none",
    );
    expect(noTrackerTypes).toEqual(["note"]);
  });

  it("marks correlation as the only widget type requiring a secondary tracker", () => {
    const requiredSecondaryTypes = ALL_WIDGET_TYPES.filter(
      (type) => WIDGET_REGISTRY[type].secondaryTracker === "required",
    );
    expect(requiredSecondaryTypes).toEqual(["correlation"]);
  });

  it("keeps WIDGET_DEFINITIONS in sync with the registry", () => {
    expect(WIDGET_DEFINITIONS).toHaveLength(ALL_WIDGET_TYPES.length);
    for (const definition of WIDGET_DEFINITIONS) {
      expect(WIDGET_REGISTRY[definition.type]).toBe(definition);
    }
  });
});
