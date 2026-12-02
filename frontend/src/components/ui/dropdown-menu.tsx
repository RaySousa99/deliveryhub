"use client";

import * as DropdownPrimitive from "@radix-ui/react-dropdown-menu";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export const DropdownMenu = DropdownPrimitive.Root;
export const DropdownMenuTrigger = DropdownPrimitive.Trigger;

interface DropdownMenuContentProps extends React.ComponentPropsWithoutRef<typeof DropdownPrimitive.Content> {
  /** Ver DialogContent — permite montar o portal dentro de uma subárvore com tema
   * escopado (painel admin) em vez de document.body. */
  container?: HTMLElement | null;
}

export const DropdownMenuContent = forwardRef<React.ElementRef<typeof DropdownPrimitive.Content>, DropdownMenuContentProps>(
  ({ className, sideOffset = 8, container, ...props }, ref) => (
    <DropdownPrimitive.Portal container={container}>
      <DropdownPrimitive.Content
        ref={ref}
        sideOffset={sideOffset}
        className={cn(
          "z-50 min-w-[10rem] rounded-xl border bg-background p-1 shadow-lg data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-95",
          className
        )}
        style={{ borderColor: "var(--color-border)" }}
        {...props}
      />
    </DropdownPrimitive.Portal>
  )
);
DropdownMenuContent.displayName = "DropdownMenuContent";

export const DropdownMenuItem = forwardRef<
  React.ElementRef<typeof DropdownPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof DropdownPrimitive.Item>
>(({ className, ...props }, ref) => (
  <DropdownPrimitive.Item
    ref={ref}
    className={cn(
      "flex cursor-pointer select-none items-center rounded-lg px-3 py-2 text-sm outline-none hover:bg-muted focus:bg-muted",
      className
    )}
    {...props}
  />
));
DropdownMenuItem.displayName = "DropdownMenuItem";

export const DropdownMenuSeparator = forwardRef<
  React.ElementRef<typeof DropdownPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof DropdownPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <DropdownPrimitive.Separator
    ref={ref}
    className={cn("my-1 h-px", className)}
    style={{ backgroundColor: "var(--color-border)" }}
    {...props}
  />
));
DropdownMenuSeparator.displayName = "DropdownMenuSeparator";
