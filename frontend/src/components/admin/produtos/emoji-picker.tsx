"use client";

import { cn } from "@/lib/utils";

const EMOJIS = [
  "🍔", "🍕", "🥤", "🍟", "🍰", "🍨", "🥩", "🍗", "🌭", "🌮",
  "🌯", "🍜", "🍝", "🍣", "🍛", "🍚", "🥟", "🍤", "🍪", "🍩",
  "🍫", "☕", "🧃", "🥛", "🍺", "🍷", "🍹", "🥗", "🍳", "🍞",
  "🥐", "🍓", "🍇", "🍍", "🥭", "🍉", "🍌", "🍎", "🍒", "🍽️",
];

interface EmojiPickerProps {
  value: string;
  onChange: (emoji: string) => void;
}

export function EmojiPicker({ value, onChange }: EmojiPickerProps) {
  return (
    <div className="grid grid-cols-8 gap-1.5 rounded-lg border border-admin-border p-2 sm:grid-cols-10">
      {EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onChange(emoji)}
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-lg text-lg transition-colors hover:bg-admin-muted",
            value === emoji && "bg-admin-primary/15 ring-2 ring-admin-primary"
          )}
          aria-label={`Selecionar emoji ${emoji}`}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
