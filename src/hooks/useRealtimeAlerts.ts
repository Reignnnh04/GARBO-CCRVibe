"use client";
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

// Supabase client (replace with your own env vars)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface Toast {
  message: string;
  type?: "success" | "warning" | "error";
}

export function useRealtimeAlerts(initialCount: number) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Add new toast
  const addToast = (toast: Toast) => {
    setToasts((prev) => [...prev, toast]);
  };

  // Dismiss toast
  const dismissToast = (index: number) => {
    setToasts((prev) => prev.filter((_, i) => i !== index));
  };

  useEffect(() => {
    // Example: listen to INSERT events on "incidents" table
    const channel = supabase
      .channel("realtime-incidents")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "incidents" },
        (payload) => {
          addToast({
            message: `🗑️ New incident: ${payload.new.description}`,
            type: "warning",
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Optional: preload initial count
  useEffect(() => {
    if (initialCount > 0) {
      addToast({ message: `Loaded ${initialCount} existing alerts`, type: "success" });
    }
  }, [initialCount]);

  return { toasts, dismissToast };
}
