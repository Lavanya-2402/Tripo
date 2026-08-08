import React from "react"
import { Toast } from "./Toast"

export interface ToastItem {
  id: string
  title?: string
  description?: string
  variant?: "default" | "destructive" | "success"
}

export function Toaster({ toasts = [], onClose }: { toasts?: ToastItem[]; onClose?: (id: string) => void }) {
  if (!toasts.length) return null

  return (
    <div className="fixed bottom-4 right-4 z-[9999] flex max-h-screen w-full flex-col-reverse p-4 sm:max-w-[420px]">
      {toasts.map((toast) => (
        <Toast key={toast.id} variant={toast.variant} onClose={() => onClose && onClose(toast.id)}>
          {toast.title && <div className="font-bold">{toast.title}</div>}
          {toast.description && <div className="text-xs opacity-90">{toast.description}</div>}
        </Toast>
      ))}
    </div>
  )
}
