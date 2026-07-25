"use client";

import { useEffect } from "react";

import { useApp } from "@/components/app/app-provider";

export function PwaRegistration() {
  const { state } = useApp();

  useEffect(() => {
    if (!("serviceWorker" in navigator)) {
      return;
    }
    void navigator.serviceWorker.register("/sw.js");
  }, []);

  useEffect(() => {
    if (
      !state.trackers.length ||
      !navigator.storage?.persist ||
      !navigator.storage?.persisted
    ) {
      return;
    }
    void navigator.storage.persisted().then((persisted) => {
      if (!persisted) {
        return navigator.storage.persist();
      }
      return persisted;
    });
  }, [state.trackers.length]);

  return null;
}
