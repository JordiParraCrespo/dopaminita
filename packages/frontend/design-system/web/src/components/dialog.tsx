"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { XIcon } from "lucide-react";
import * as React from "react";

import { cn } from "../lib/utils";
import { Button } from "./button";

function Dialog({ ...props }: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({ ...props }: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({ ...props }: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({
  className,
  ...props
}: DialogPrimitive.Backdrop.Props) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 bg-scrim duration-200 data-closed:animate-out data-closed:fade-out-0 data-open:animate-in data-open:fade-in-0",
        className,
      )}
      {...props}
    />
  );
}

/**
 * The dialog card: a flex column, capped at the viewport, that does not scroll
 * itself. A tall one puts its middle in a `DialogBody`, the only part that
 * scrolls. Under 520px of height the pinned parts alone would not fit, so
 * there the whole card scrolls instead.
 *
 * On a phone it is a sheet that comes up from the bottom, where the thumb is.
 */
function DialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: DialogPrimitive.Popup.Props & {
  showCloseButton?: boolean;
}) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        className={cn(
          "group/dialog fixed inset-x-0 bottom-0 z-50 flex max-h-[calc(100svh-2rem)] w-full flex-col gap-5 scrollbar-thin overflow-y-auto rounded-t-4xl bg-popover p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-base text-popover-foreground shadow-modal duration-300 ease-out outline-none data-closed:animate-out data-closed:duration-150 data-closed:slide-out-to-bottom-10 data-closed:fade-out-0 data-open:animate-in data-open:slide-in-from-bottom-24 data-open:fade-in-0 sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-h-[calc(100svh-4rem)] sm:max-w-120 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-4xl sm:p-7 sm:data-closed:slide-out-to-bottom-0 sm:data-closed:zoom-out-95 sm:data-open:slide-in-from-bottom-0 sm:data-open:zoom-in-95 [@media(min-height:520px)]:has-[[data-slot=dialog-body]]:overflow-hidden",
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            render={
              <Button variant="secondary" className="absolute top-5 right-5" size="icon-sm" />
            }
          >
            <XIcon />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Popup>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn(
        "flex shrink-0 flex-col gap-2 pr-10",
        className,
      )}
      {...props}
    />
  );
}

/**
 * The one part of a tall dialog that scrolls. `flex-auto` and not `flex-1`,
 * whose 0% basis makes a card that sizes to its content collapse it; the
 * negative margin lets the scrollbar ride the card's edge.
 */
function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-body"
      className={cn(
        "-mx-6 min-h-0 flex-auto scrollbar-thin overflow-y-auto overscroll-contain px-6 sm:-mx-7 sm:px-7 [@media(max-height:519.98px)]:min-h-fit [@media(max-height:519.98px)]:overflow-visible",
        className,
      )}
      {...props}
    />
  );
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean;
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex shrink-0 flex-col-reverse gap-2.5 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close render={<Button variant="outline" />}>
          Close
        </DialogPrimitive.Close>
      )}
    </div>
  );
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-xl font-semibold text-pretty", className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "leading-normal text-pretty text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
