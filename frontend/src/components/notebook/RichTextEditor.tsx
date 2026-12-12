"use client";

import {
  Bold,
  CheckSquare,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Underline,
} from "lucide-react";
import { useEffect, useRef } from "react";

import { cn } from "@/lib/cn";
import { escapeHtml } from "@/lib/note";

const CHECKLIST_HTML =
  '<ul data-type="checklist"><li data-checked="false"><span class="note-check" contenteditable="false">☐</span> Checklist item</li></ul><p><br></p>';

export interface RichTextEditorProps {
  initialHtml: string;
  onChange: (html: string) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

/**
 * Lightweight rich-text editor built on contentEditable.
 *
 * It intentionally supports only the formatting the Notebook needs: headings,
 * inline emphasis, lists, checklists and links. The backend sanitizes the saved
 * HTML with an allow-list, so script/style/event attributes never persist.
 */
export function RichTextEditor({
  initialHtml,
  onChange,
  disabled = false,
  placeholder = "Write your note…",
  className,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    if (editor.innerHTML !== initialHtml) {
      editor.innerHTML = initialHtml;
    }
  }, [initialHtml]);

  const emit = () => {
    const editor = editorRef.current;
    if (!editor) return;
    onChange(editor.innerHTML === "<br>" ? "" : editor.innerHTML);
  };

  const run = (command: string, value?: string) => {
    if (disabled) return;
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    emit();
  };

  const insertChecklist = () => {
    if (disabled) return;
    editorRef.current?.focus();
    document.execCommand("insertHTML", false, CHECKLIST_HTML);
    emit();
  };

  const insertLink = () => {
    if (disabled) return;
    const raw = window.prompt("Link URL", "https://");
    if (!raw) return;
    const trimmed = raw.trim();
    const url = /^(https?:\/\/|mailto:)/i.test(trimmed) ? trimmed : `https://${trimmed}`;
    editorRef.current?.focus();
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      document.execCommand("insertHTML", false, `<a href="${escapeHtml(url)}">${escapeHtml(url)}</a>`);
    } else {
      document.execCommand("createLink", false, url);
    }
    emit();
  };

  const toggleChecklistItem = (target: EventTarget | null) => {
    if (disabled) return;
    const element = target as HTMLElement | null;
    const check = element?.closest?.(".note-check");
    if (!check) return;
    const item = check.closest("li");
    const checked = item?.getAttribute("data-checked") === "true";
    if (item) item.setAttribute("data-checked", checked ? "false" : "true");
    check.textContent = checked ? "☐" : "☑";
    emit();
  };

  const button = "flex h-8 w-8 items-center justify-center rounded-md text-ink-faint transition-colors hover:bg-white/[0.07] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:opacity-40";
  const divider = <span className="mx-1 h-5 w-px bg-line" aria-hidden />;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-line bg-surface focus-within:border-accent/60",
        disabled && "opacity-60",
        className,
      )}
    >
      <div
        role="toolbar"
        aria-label="Text formatting"
        className="flex flex-wrap items-center gap-0.5 border-b border-line bg-elevated px-2 py-1.5"
        onMouseDown={(event) => event.preventDefault()}
      >
        <button type="button" className={button} aria-label="Heading 1" title="Heading 1" disabled={disabled} onClick={() => run("formatBlock", "H1")}>
          <Heading1 className="h-4 w-4" aria-hidden />
        </button>
        <button type="button" className={button} aria-label="Heading 2" title="Heading 2" disabled={disabled} onClick={() => run("formatBlock", "H2")}>
          <Heading2 className="h-4 w-4" aria-hidden />
        </button>
        <button type="button" className={button} aria-label="Heading 3" title="Heading 3" disabled={disabled} onClick={() => run("formatBlock", "H3")}>
          <Heading3 className="h-4 w-4" aria-hidden />
        </button>
        {divider}
        <button type="button" className={button} aria-label="Bold" title="Bold" disabled={disabled} onClick={() => run("bold")}>
          <Bold className="h-4 w-4" aria-hidden />
        </button>
        <button type="button" className={button} aria-label="Italic" title="Italic" disabled={disabled} onClick={() => run("italic")}>
          <Italic className="h-4 w-4" aria-hidden />
        </button>
        <button type="button" className={button} aria-label="Underline" title="Underline" disabled={disabled} onClick={() => run("underline")}>
          <Underline className="h-4 w-4" aria-hidden />
        </button>
        {divider}
        <button type="button" className={button} aria-label="Bullet list" title="Bullet list" disabled={disabled} onClick={() => run("insertUnorderedList")}>
          <List className="h-4 w-4" aria-hidden />
        </button>
        <button type="button" className={button} aria-label="Numbered list" title="Numbered list" disabled={disabled} onClick={() => run("insertOrderedList")}>
          <ListOrdered className="h-4 w-4" aria-hidden />
        </button>
        <button type="button" className={button} aria-label="Checklist" title="Checklist" disabled={disabled} onClick={insertChecklist}>
          <CheckSquare className="h-4 w-4" aria-hidden />
        </button>
        <button type="button" className={button} aria-label="Insert link" title="Insert link" disabled={disabled} onClick={insertLink}>
          <Link2 className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <div
        ref={editorRef}
        role="textbox"
        aria-multiline="true"
        aria-label="Note content"
        tabIndex={0}
        contentEditable={!disabled}
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={emit}
        onBlur={emit}
        onClick={(event) => toggleChecklistItem(event.target)}
        className="note-content min-h-[240px] max-h-[52vh] overflow-y-auto px-4 py-3 text-[13.5px] leading-relaxed text-ink outline-none"
      />
    </div>
  );
}

export default RichTextEditor;
