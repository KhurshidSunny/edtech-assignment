"use client";

import { useEffect, useState } from "react";

import type { SyncStatus } from "@/types";

export function useNetworkStatus(): SyncStatus {
  const [status, setStatus] = useState<SyncStatus>(() => {
    if (typeof navigator === "undefined") {
      return "online";
    }

    return navigator.onLine ? "online" : "offline";
  });

  useEffect(() => {
    const handleOnline = () => {
      setStatus("online");
    };

    const handleOffline = () => {
      setStatus("offline");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return status;
}
