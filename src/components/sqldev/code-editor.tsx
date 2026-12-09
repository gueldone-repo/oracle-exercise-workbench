import { useImperativeHandle, useLayoutEffect, useRef, type Ref } from "react";
import { highlightSql } from "./highlight";

const TEXT = "m-0 whitespace-pre p-0 pl-3 pr-6 font-mono text-[13px] leading-6";

/** Editable SQL worksheet: a transparent textarea over the highlighted text, with a line-number gutter. */
export function CodeEditor({ value, onChange, readOnly, label, placeholder, ref }: {
  value: string; onChange: (v: string) => void; readOnly?: boolean; label: string; placeholder?: string; ref?: Ref<HTMLTextAreaElement>;
}) {
  const gutter = useRef<HTMLDivElement>(null);
  const pre = useRef<HTMLPreElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => area.current!, []);
  const sync = () => {
    const t = area.current;
    if (!t) return;
    if (pre.current) { pre.current.scrollTop = t.scrollTop; pre.current.scrollLeft = t.scrollLeft; }
    if (gutter.current) gutter.current.scrollTop = t.scrollTop;
  };
  // The colored text sits under a transparent textarea, so it must follow the textarea's scroll after every change too.
  useLayoutEffect(sync, [value]);
  const lines = value.split("\n");
  return (
    <div className="flex h-full bg-sqd-bg">
      <div ref={gutter} aria-hidden className="w-12 shrink-0 overflow-hidden border-r border-sqd-line bg-sqd-chrome pr-2 text-right font-mono text-[13px] leading-6 text-sqd-muted select-none">
        {lines.map((_, i) => <div key={i}>{i + 1}</div>)}
        <div className="h-6" />
      </div>
      <div className="relative min-w-0 flex-1">
        <pre ref={pre} aria-hidden className={`${TEXT} pointer-events-none absolute inset-0 overflow-hidden text-sqd-text`}>
          {lines.map((l, i) => <div key={i}>{highlightSql(l)}</div>)}
        </pre>
        <textarea
          ref={area}
          value={value}
          readOnly={readOnly}
          wrap="off"
          spellCheck={false}
          aria-label={label}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          onScroll={sync}
          className={`${TEXT} absolute inset-0 h-full w-full resize-none overflow-auto bg-transparent text-transparent caret-sqd-text outline-hidden selection:bg-sqd-select placeholder:text-sqd-muted`}
        />
      </div>
    </div>
  );
}
