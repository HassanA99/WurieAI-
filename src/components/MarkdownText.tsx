import * as React from "react";
import { Check, Copy, Eye, Terminal } from "lucide-react";

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function renderInline(text: string): React.ReactNode[] {
  const tokens = text.split(
    /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g
  );
  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return (
        <strong
          key={idx}
          className="font-semibold text-zinc-950 dark:text-white"
        >
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (
      token.startsWith("*") &&
      token.endsWith("*") &&
      !token.startsWith("**") &&
      token.length > 2
    ) {
      return (
        <em key={idx} className="italic text-zinc-800 dark:text-zinc-200">
          {token.slice(1, -1)}
        </em>
      );
    }
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code
          key={idx}
          className="rounded-md bg-zinc-200/75 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[12.5px] text-[#45148E] dark:text-violet-300"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      if (isSafeHttpUrl(href)) {
        return (
          <a
            key={idx}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#45148E] dark:text-violet-400 underline underline-offset-3 hover:opacity-80"
          >
            {label}
          </a>
        );
      }
      return <React.Fragment key={idx}>{label}</React.Fragment>;
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

function CodeBlock({
  lang,
  code,
  onOpenCanvas,
}: {
  lang: string;
  code: string;
  onOpenCanvas?: (payload: { lang: string; code: string }) => void;
}) {
  const [copied, setCopied] = React.useState(false);

  const normalizedLang = (lang || "").toLowerCase();
  const isPreviewable =
    normalizedLang === "html" ||
    normalizedLang === "htm" ||
    normalizedLang === "svg";
  const showCanvasBtn =
    Boolean(onOpenCanvas) &&
    (isPreviewable || code.split("\n").length >= 4);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="my-3.5 overflow-hidden rounded-2xl border border-zinc-200 dark:border-white/10 bg-[#0D0D12] text-zinc-100">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#14141B] px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-400">
          <Terminal className="h-3 w-3 text-violet-400" />
          <span>{lang || "code"}</span>
        </span>
        <div className="flex items-center gap-1.5">
          {showCanvasBtn && onOpenCanvas && (
            <button
              type="button"
              onClick={() => onOpenCanvas({ lang: lang || "code", code })}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/8 px-2.5 py-1 font-mono text-[11px] text-violet-300 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
            >
              <Eye className="h-3 w-3" />
              <span>{isPreviewable ? "Preview" : "Canvas"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] text-zinc-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>Copy code</span>
              </>
            )}
          </button>
        </div>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[12.5px] leading-relaxed text-zinc-200">
        <code>{code}</code>
      </pre>
    </div>
  );
}

type Segment =
  | { type: "code"; lang: string; code: string }
  | { type: "text"; text: string };

function splitCodeSegments(content: string): Segment[] {
  const segments: Segment[] = [];
  const lines = content.split("\n");
  let inCode = false;
  let codeLang = "";
  let codeLines: string[] = [];
  let textLines: string[] = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!inCode && trimmed.startsWith("```")) {
      if (textLines.length > 0) {
        segments.push({ type: "text", text: textLines.join("\n") });
        textLines = [];
      }
      inCode = true;
      codeLang = trimmed.slice(3).trim();
      codeLines = [];
    } else if (inCode && trimmed === "```") {
      segments.push({
        type: "code",
        lang: codeLang,
        code: codeLines.join("\n"),
      });
      inCode = false;
      codeLang = "";
      codeLines = [];
    } else if (inCode) {
      codeLines.push(rawLine);
    } else {
      textLines.push(rawLine);
    }
  }

  if (inCode) {
    segments.push({
      type: "code",
      lang: codeLang,
      code: codeLines.join("\n"),
    });
  } else if (textLines.length > 0) {
    segments.push({ type: "text", text: textLines.join("\n") });
  }

  return segments;
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/.test(trimmed);
}

function renderTextBlocks(text: string): React.ReactNode[] {
  const lines = text.split("\n");
  const nodes: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      i += 1;
      continue;
    }

    // Markdown Table detection
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = parseTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes("|")) {
        rows.push(parseTableRow(lines[i]));
        i += 1;
      }
      nodes.push(
        <div
          key={`tbl-${i}`}
          className="my-3 overflow-x-auto rounded-xl border border-zinc-200 dark:border-white/10"
        >
          <table className="w-full border-collapse text-left text-[13.5px]">
            <thead className="bg-zinc-100/80 dark:bg-white/[0.04]">
              <tr>
                {headers.map((h, hIdx) => (
                  <th
                    key={hIdx}
                    className="border-b border-zinc-200 dark:border-white/10 px-3.5 py-2.5 font-semibold text-zinc-950 dark:text-white"
                  >
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/80 dark:divide-white/8">
              {rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {headers.map((_, cIdx) => (
                    <td
                      key={cIdx}
                      className="px-3.5 py-2.5 text-zinc-700 dark:text-zinc-300 tabular-nums"
                    >
                      {renderInline(row[cIdx] ?? "")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(line)) {
      nodes.push(
        <hr
          key={`hr-${i}`}
          className="my-4 border-zinc-200/80 dark:border-white/10"
        />
      );
      i += 1;
      continue;
    }

    // Blockquote (clean rounded callout — no thick left accent border)
    if (line.startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        quoteLines.push(lines[i].trim().slice(2));
        i += 1;
      }
      nodes.push(
        <blockquote
          key={`bq-${i}`}
          className="my-2.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.03] px-4 py-2.5 text-[14.5px] leading-relaxed text-zinc-700 dark:text-zinc-300"
        >
          {quoteLines.map((ql, qIdx) => (
            <p key={qIdx}>{renderInline(ql)}</p>
          ))}
        </blockquote>
      );
      continue;
    }

    if (line.startsWith("### ")) {
      nodes.push(
        <h4
          key={`h4-${i}`}
          className="pt-2 font-display text-[15px] font-semibold tracking-tight text-zinc-950 dark:text-white"
        >
          {renderInline(line.slice(4))}
        </h4>
      );
      i += 1;
      continue;
    }

    if (line.startsWith("## ") || line.startsWith("# ")) {
      const headingText = line.startsWith("## ")
        ? line.slice(3)
        : line.slice(2);
      nodes.push(
        <h3
          key={`h3-${i}`}
          className="pt-2.5 font-display text-base font-semibold tracking-tight text-zinc-950 dark:text-white"
        >
          {renderInline(headingText)}
        </h3>
      );
      i += 1;
      continue;
    }

    if (line.startsWith("- ") || line.startsWith("• ") || line.startsWith("* ")) {
      nodes.push(
        <div key={`ul-${i}`} className="flex items-start gap-3 pl-1">
          <span
            aria-hidden="true"
            className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#45148E] dark:bg-violet-400"
          />
          <span className="flex-1">{renderInline(line.slice(2))}</span>
        </div>
      );
      i += 1;
      continue;
    }

    const numMatch = line.match(/^(\d+\.)\s+(.*)$/);
    if (numMatch) {
      nodes.push(
        <div key={`ol-${i}`} className="flex items-start gap-2.5 pl-1">
          <span className="font-mono text-xs font-semibold text-[#45148E] dark:text-violet-400 tabular-nums mt-1 shrink-0">
            {numMatch[1]}
          </span>
          <span className="flex-1">{renderInline(numMatch[2])}</span>
        </div>
      );
      i += 1;
      continue;
    }

    nodes.push(<p key={`p-${i}`}>{renderInline(line)}</p>);
    i += 1;
  }

  return nodes;
}

export function MarkdownText({
  content,
  onOpenCanvas,
}: {
  content: string;
  onOpenCanvas?: (payload: { lang: string; code: string }) => void;
}) {
  const segments = splitCodeSegments(content);

  return (
    <div className="space-y-3 text-[15px] leading-[1.7] text-zinc-800 dark:text-zinc-200">
      {segments.map((segment, segIdx) =>
        segment.type === "code" ? (
          <CodeBlock
            key={segIdx}
            lang={segment.lang}
            code={segment.code}
            onOpenCanvas={onOpenCanvas}
          />
        ) : (
          <React.Fragment key={segIdx}>
            {renderTextBlocks(segment.text)}
          </React.Fragment>
        )
      )}
    </div>
  );
}
