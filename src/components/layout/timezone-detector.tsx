"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { apiFetch } from "@/lib/api/client";

const CHECKED_KEY = "pv-timezone-checked";

export function TimezoneDetector() {
  const router = useRouter();

  useEffect(() => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!timezone || sessionStorage.getItem(CHECKED_KEY) === timezone) return;

    sessionStorage.setItem(CHECKED_KEY, timezone);
    apiFetch<{ changed: boolean }>("/api/me/timezone", {
      method: "POST",
      body: { timezone },
    })
      .then(({ changed }) => {
        if (changed) router.refresh();
      })
      .catch(() => sessionStorage.removeItem(CHECKED_KEY));
  }, [router]);

  return null;
}
