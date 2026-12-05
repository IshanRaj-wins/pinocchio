"use client";

import { useRef, useState, type ReactNode } from "react";
import { FileText, TriangleAlert, Upload } from "lucide-react";
import { Button } from "./Button";

export type DropZoneState =
  | { kind: "empty" }
  | { kind: "reading"; name: string; detail?: string; progress?: number }
  | { kind: "chosen"; name: string; detail?: string }
  | { kind: "error"; name?: string; message: string };

/**
 * Big drop target with a "Choose" button for touch. Used for the photo (X-Ray) and the .eml (Mail Seal).
 * `capture="environment"` opens the rear camera on phones (photo uploads only).
 */
export function DropZone({
  state,
  onFiles,
  accept,
  capture,
  title,
  hint,
  chooseLabel = "Choose a file",
  icon,
  secondary,
  className = "",
}: {
  state: DropZoneState;
  onFiles?: (files: File[]) => void;
  accept?: string;
  capture?: "environment" | "user";
  title: string;
  /** Privacy line, e.g. "The photo is sent only to read the text." */
  hint?: ReactNode;
  chooseLabel?: string;
  icon?: ReactNode;
  /**
   * A second, quieter button with its own file type and no camera, e.g. "Choose a PDF" next to the
   * photo button (with `capture` set, phones open the camera and never show the file picker).
   */
  secondary?: { label: string; accept: string };
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const input2 = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onFiles?.([...e.dataTransfer.files]);
      }}
      className={`rounded-[2px] border border-dashed p-5 text-center transition-colors duration-200 ease-out ${
        over ? "border-ink bg-paper-2" : "border-rule-strong bg-paper-3"
      } ${className}`}
    >
      <input
        ref={input}
        type="file"
        accept={accept}
        capture={capture}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          onFiles?.([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
      {secondary && (
        <input
          ref={input2}
          type="file"
          accept={secondary.accept}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            onFiles?.([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      )}

      {state.kind === "empty" ? (
        <div className="flex flex-col items-center gap-3 py-4">
          {icon ?? (
            <Upload
              aria-hidden
              size={26}
              strokeWidth={1.5}
              className="text-ink-2"
            />
          )}
          <p className="max-w-[22ch] font-display text-2xl leading-tight">
            {title}
          </p>
          {hint && <p className="max-w-[40ch] text-sm text-ink-2">{hint}</p>}
        </div>
      ) : (
        <div className="flex items-center gap-3 py-2 text-left">
          {state.kind === "error" ? (
            <TriangleAlert
              aria-hidden
              size={22}
              strokeWidth={1.75}
              className="shrink-0 text-caution"
            />
          ) : (
            <FileText
              aria-hidden
              size={22}
              strokeWidth={1.5}
              className="shrink-0 text-ink-2"
            />
          )}
          <div className="min-w-0 flex-1">
            {state.name && (
              <p className="truncate font-medium text-ink" translate="no">
                {state.name}
              </p>
            )}
            {state.kind === "error" ? (
              <p role="alert" className="text-sm text-caution">
                {state.message}
              </p>
            ) : (
              <p className="text-sm text-ink-2 tabular-nums">
                {state.kind === "reading"
                  ? (state.detail ?? "Reading…")
                  : state.detail}
              </p>
            )}
          </div>
        </div>
      )}

      {state.kind === "reading" && state.progress !== undefined && (
        <div
          role="progressbar"
          aria-label="Reading"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(state.progress * 100)}
          className="mt-3 h-1 overflow-hidden bg-rule"
        >
          <div
            className="h-full w-full origin-left bg-ink transition-transform duration-200 ease-out"
            style={{ transform: `scaleX(${state.progress})` }}
          />
        </div>
      )}

      {state.kind !== "reading" && (
        <div className="mt-4 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
          <Button
            className="w-full sm:w-auto"
            variant={state.kind === "empty" ? "primary" : "secondary"}
            onClick={() => input.current?.click()}
          >
            {chooseLabel}
          </Button>
          {secondary && (
            <Button
              className="w-full sm:w-auto"
              variant="secondary"
              onClick={() => input2.current?.click()}
            >
              {secondary.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
