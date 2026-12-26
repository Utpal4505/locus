"use client";

import * as React from "react";
import {
  Clock,
  Bold,
  Italic,
  Heading2,
  List,
  Code,
  Copy,
  Check,
  X,
  Minimize2,
  Maximize2,
  Eye,
  EyeOff,
  FileText,
  Sparkles,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/common/markdown-renderer";
import { cn } from "@/lib/utils";

// Helper to format seconds into mm:ss or hh:mm:ss
function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return "00:00";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);

  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export interface NotesOverlayProps {
  isOpen: boolean;
  isMinimized: boolean;
  onClose: () => void;
  onToggleMinimize: () => void;
  onToggleFullscreen?: () => void;
  notesContent: string;
  onNotesChange: (value: string) => void;
  currentTime: number;
  isSaving: boolean;
  onSeek: (seconds: number) => void;
  isFullscreen?: boolean;
}

export function NotesOverlay({
  isOpen,
  isMinimized,
  onClose,
  onToggleMinimize,
  onToggleFullscreen,
  notesContent,
  onNotesChange,
  currentTime,
  isSaving,
  onSeek,
  isFullscreen = false,
}: NotesOverlayProps) {
  const [notesTab, setNotesTab] = React.useState<"write" | "preview">("write");
  const [isTranslucent, setIsTranslucent] = React.useState(true);
  const [copied, setCopied] = React.useState(false);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  // Quick Timestamp insertion into notes
  const handleInsertTimestamp = React.useCallback(() => {
    setNotesTab("write");
    const stamp = `[${formatTime(currentTime)}]`;
    const textarea = textareaRef.current;

    if (!textarea) {
      const newContent = `${notesContent ? notesContent + "\n" : ""}${stamp} `;
      onNotesChange(newContent);
      return;
    }

    const start = textarea.selectionStart ?? notesContent.length;
    const end = textarea.selectionEnd ?? notesContent.length;
    const before = notesContent.substring(0, start);
    const after = notesContent.substring(end);
    const insertText = `${before && !before.endsWith("\n") && !before.endsWith(" ") ? " " : ""}${stamp} `;
    const newContent = `${before}${insertText}${after}`;

    onNotesChange(newContent);

    setTimeout(() => {
      textarea.focus();
      const nextPos = start + insertText.length;
      textarea.setSelectionRange(nextPos, nextPos);
    }, 0);
  }, [currentTime, notesContent, onNotesChange]);

  // Insert markdown formatting wrapper
  const handleInsertMarkdown = (prefix: string, suffix = "") => {
    setNotesTab("write");
    const textarea = textareaRef.current;

    if (!textarea) {
      onNotesChange(`${notesContent}${prefix}${suffix}`);
      return;
    }

    const start = textarea.selectionStart ?? notesContent.length;
    const end = textarea.selectionEnd ?? notesContent.length;
    const selectedText = notesContent.substring(start, end);

    let nextStart = start + prefix.length;
    let nextEnd = nextStart;
    let replacement = "";

    if (selectedText) {
      replacement = `${prefix}${selectedText}${suffix}`;
      nextStart = start + prefix.length;
      nextEnd = nextStart + selectedText.length;
    } else {
      replacement = `${prefix}${suffix}`;
      nextStart = start + prefix.length;
      nextEnd = nextStart;
    }

    const newContent =
      notesContent.substring(0, start) +
      replacement +
      notesContent.substring(end);

    onNotesChange(newContent);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(nextStart, nextEnd);
    }, 0);
  };

  // Copy notes to clipboard
  const handleCopyNotes = async () => {
    if (!notesContent) return;
    try {
      await navigator.clipboard.writeText(notesContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  if (!isOpen) return null;

  // Minimized Compact Pill
  if (isMinimized) {
    return (
      <div
        className={cn(
          "absolute z-40 animate-in fade-in slide-in-from-top-1 select-none",
          isFullscreen ? "top-4 right-4" : "top-3 right-3",
        )}
      >
        <div className="flex items-center gap-1.5 p-1 px-2.5 rounded-lg bg-surface-1/90 backdrop-blur-md border-2 border-border-strong shadow-brutal text-xs font-bold text-foreground">
          <button
            type="button"
            onClick={onToggleMinimize}
            className="flex items-center gap-1.5 hover:text-primary transition-colors cursor-pointer"
            title="Expand Live Notes (Alt+N)"
          >
            <FileText className="w-3.5 h-3.5 text-primary" />
            <span>Notes</span>
            <span className="flex items-center gap-1 text-[10px] font-mono font-normal opacity-70">
              <span
                className={cn(
                  "w-1.5 h-1.5 rounded-full",
                  isSaving ? "bg-amber-500 animate-pulse" : "bg-emerald-500",
                )}
              />
              {isSaving ? "Saving..." : "Saved"}
            </span>
          </button>

          <span className="text-border-strong">|</span>

          {/* 1-Tap Timestamp while minimized */}
          <button
            type="button"
            onClick={handleInsertTimestamp}
            className="flex items-center gap-1 text-[11px] font-mono text-primary hover:underline cursor-pointer"
            title="Insert live timestamp into note"
          >
            <Clock className="w-3 h-3 stroke-[2.2]" />
            <span>+ [{formatTime(currentTime)}]</span>
          </button>

          <span className="text-border-strong">|</span>

          <button
            type="button"
            onClick={onClose}
            className="p-0.5 rounded hover:bg-surface-3 text-muted-foreground hover:text-foreground cursor-pointer"
            title="Close overlay"
            aria-label="Close notes overlay"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  // Full Floating Notes Overlay Card
  return (
    <div
      className={cn(
        "absolute z-40 w-80 sm:w-96 max-w-[calc(100vw-1.5rem)] flex flex-col rounded-lg border-2 border-border-strong shadow-brutal animate-in fade-in zoom-in-95 transition-colors",
        isFullscreen ? "top-4 right-4" : "top-3 right-3",
        isTranslucent
          ? "bg-surface-1/80 backdrop-blur-md"
          : "bg-surface-1/98 backdrop-blur-none",
      )}
    >
      {/* Header Bar */}
      <div className="p-2 border-b-2 border-border bg-surface-2/70 flex items-center justify-between gap-1 select-none">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-4 h-4 text-primary shrink-0" />
          <span className="text-xs font-bold text-foreground truncate">
            Live Notes
          </span>
          <div className="flex items-center gap-1 text-[10px] font-mono text-muted-foreground shrink-0">
            <span
              className={cn(
                "w-1.5 h-1.5 rounded-full",
                isSaving ? "bg-amber-500 animate-pulse" : "bg-emerald-500",
              )}
            />
            <span>{isSaving ? "Saving..." : "Saved"}</span>
          </div>
        </div>

        {/* Header Action Icons */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Opacity Toggle Button */}
          <button
            type="button"
            onClick={() => setIsTranslucent((prev) => !prev)}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-surface-3 transition-colors cursor-pointer"
            title={
              isTranslucent
                ? "Switch to solid opaque background"
                : "Switch to translucent glassmorphism"
            }
            aria-label="Toggle background opacity"
          >
            {isTranslucent ? (
              <Eye className="w-3.5 h-3.5" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" />
            )}
          </button>

          {/* Fullscreen Toggle Button */}
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-surface-3 transition-colors cursor-pointer"
              title={
                isFullscreen ? "Exit Fullscreen (F)" : "Enter Fullscreen with Notes (F)"
              }
              aria-label="Toggle Fullscreen"
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5 text-primary" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5 text-primary" />
              )}
            </button>
          )}

          {/* Minimize Button */}
          <button
            type="button"
            onClick={onToggleMinimize}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-surface-3 transition-colors cursor-pointer"
            title="Minimize to floating pill (Alt+N)"
            aria-label="Minimize overlay"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-surface-3 transition-colors cursor-pointer"
            title="Close overlay"
            aria-label="Close overlay"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Markdown Toolbar */}
      <div className="p-1.5 border-b border-border bg-surface-2/40 flex items-center justify-between gap-1 flex-wrap select-none">
        <div className="flex items-center gap-0.5">
          {/* 1-Tap Timestamp */}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleInsertTimestamp}
            className="h-6 px-2 rounded text-[11px] font-mono font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-all cursor-pointer flex items-center gap-1 shadow-xs active:scale-95"
            title="Insert live timestamp into note"
          >
            <Clock className="w-3 h-3 stroke-[2.2]" />
            <span>+ [{formatTime(currentTime)}]</span>
          </button>

          {/* Bold */}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleInsertMarkdown("**", "**")}
            className="p-1 rounded hover:bg-surface-3 cursor-pointer text-muted-foreground hover:text-foreground"
            title="Bold (**text**)"
          >
            <Bold className="w-3 h-3 stroke-[2.5]" />
          </button>

          {/* Italic */}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleInsertMarkdown("*", "*")}
            className="p-1 rounded hover:bg-surface-3 cursor-pointer text-muted-foreground hover:text-foreground"
            title="Italic (*text*)"
          >
            <Italic className="w-3 h-3 stroke-[2.5]" />
          </button>

          {/* Heading */}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleInsertMarkdown("## ")}
            className="p-1 rounded hover:bg-surface-3 cursor-pointer text-muted-foreground hover:text-foreground"
            title="Heading 2 (## Title)"
          >
            <Heading2 className="w-3 h-3 stroke-[2.5]" />
          </button>

          {/* List */}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleInsertMarkdown("- ")}
            className="p-1 rounded hover:bg-surface-3 cursor-pointer text-muted-foreground hover:text-foreground"
            title="Bullet List (- item)"
          >
            <List className="w-3 h-3 stroke-[2.5]" />
          </button>

          {/* Code */}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleInsertMarkdown("```\n", "\n```")}
            className="p-1 rounded hover:bg-surface-3 cursor-pointer text-muted-foreground hover:text-foreground"
            title="Code Block"
          >
            <Code className="w-3 h-3 stroke-[2.5]" />
          </button>
        </div>

        {/* Right side: Mode Switch (Write/Preview) & Copy */}
        <div className="flex items-center gap-1">
          <div className="flex items-center border border-border rounded overflow-hidden bg-surface-1">
            <button
              type="button"
              onClick={() => setNotesTab("write")}
              className={cn(
                "px-1.5 py-0.5 text-[10px] font-bold transition-colors cursor-pointer",
                notesTab === "write"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Write
            </button>
            <button
              type="button"
              onClick={() => setNotesTab("preview")}
              className={cn(
                "px-1.5 py-0.5 text-[10px] font-bold transition-colors cursor-pointer",
                notesTab === "preview"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Preview
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopyNotes}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-surface-3 transition-colors cursor-pointer"
            title="Copy notes to clipboard"
            aria-label="Copy notes"
          >
            {copied ? (
              <Check className="w-3 h-3 text-emerald-500" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
          </button>
        </div>
      </div>

      {/* Editor / Preview Body */}
      <div className="relative">
        {notesTab === "write" ? (
          <textarea
            ref={textareaRef}
            value={notesContent}
            onChange={(e) => onNotesChange(e.target.value)}
            onKeyDown={(e) => {
              // Crucial: prevent keystrokes from bubbling to player shortcuts
              e.stopPropagation();
            }}
            placeholder="Type notes while watching... Use + Timestamp to link video moments."
            className="w-full h-52 sm:h-60 p-2.5 text-xs font-mono bg-transparent text-foreground placeholder:text-muted-foreground/60 resize-none outline-none focus:ring-0 leading-relaxed overflow-y-auto"
            aria-label="Video notes editor"
          />
        ) : (
          <div className="w-full h-52 sm:h-60 p-2.5 overflow-y-auto text-xs leading-relaxed">
            {notesContent ? (
              <MarkdownRenderer content={notesContent} onSeek={onSeek} />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground">
                <Sparkles className="w-5 h-5 mb-1.5 opacity-40" />
                <p className="text-[11px] font-mono">No notes written yet.</p>
                <p className="text-[10px] text-muted-foreground/70">
                  Switch to Write mode to capture thoughts.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Hint Strip */}
      <div className="px-2 py-1 border-t border-border bg-surface-2/40 flex items-center justify-between text-[10px] font-mono text-muted-foreground select-none">
        <span>Alt + N to toggle</span>
        <span>Click timestamps to seek</span>
      </div>
    </div>
  );
}
