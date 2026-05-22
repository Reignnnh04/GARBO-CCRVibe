"use client";
import React from "react";

interface ToastContainerProps {
  toasts?: string[];
  onDismiss?: (index: number) => void;
}

export function ToastContainer({ toasts = [], onDismiss }: ToastContainerProps) {
  return (
    <div className="fixed bottom-4 right-4 space-y-2 z-50">
      {toasts.map((msg, i) => (
        <div
          key={i}
          className="bg-green-500 text-white px-4 py-2 rounded shadow flex justify-between items-center"
        >
          <span>{msg}</span>
          {onDismiss && (
            <button
              onClick={() => onDismiss(i)}
              className="ml-2 text-xs text-white hover:text-gray-200"
            >
              ✖
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
