import * as React from "react";
import { Check, Copy, Eye } from "lucide-react";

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
          className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]"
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
        <em key={idx} className="italic text-[#3E3C37] dark:text-[#D5D0C5]">
          {token.slice(1, -1)}
        </em>
      );
    }
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code
          key={idx}
          className="rounded-md bg-[#F3F4F8] dark:bg-white/10 px-1.5 py-0.5 font-mono text-[12.5px] text-[#2836D8] dark:text-[#5B76FF]"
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
            className="font-medium text-[#2836D8] dark:text-[#5B76FF] underline underline-offset-3 hover:opacity-80"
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
    <div className="my-3.5 overflow-hidden rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-[#0F1420] text-[#F4F6FA]">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#1B1C20] px-4 py-2.5">
        <span className="text-xs font-semibold text-[#9CA5B8]">
          {lang || "code"}
        </span>
        <div className="flex items-center gap-1.5">
          {showCanvasBtn && onOpenCanvas && (
            <button
              type="button"
              onClick={() => onOpenCanvas({ lang: lang || "code", code })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 font-mono text-[11px] text-[#5B76FF] hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
            >
              <Eye className="h-3 w-3" />
              <span>{isPreviewable ? "Preview" : "Canvas"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-[11px] text-zinc-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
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
          className="my-3 overflow-x-auto rounded-xl border border-[#CDD3E0] dark:border-white/10"
        >
          <table className="w-full border-collapse text-left text-[13.5px]">
            <thead className="bg-[#F3F4F8]/70 dark:bg-white/[0.04]">
              <tr>
                {headers.map((h, hIdx) => (
                  <th
                    key={hIdx}
                    dir="auto"
                    className="border-b border-[#CDD3E0] dark:border-white/10 px-3.5 py-2.5 font-semibold text-[#0F1420] dark:text-[#F4F6FA]"
                  >
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E6EE] dark:divide-white/8">
              {rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {headers.map((_, cIdx) => (
                    <td
                      key={cIdx}
                      dir="auto"
                      className="px-3.5 py-2.5 text-[#4E5668] dark:text-[#D5D0C5] tabular-nums"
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
          className="my-4 border-[#E3E6EE] dark:border-white/10"
        />
      );
      i += 1;
      continue;
    }

    // Blockquote
    if (line.startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        quoteLines.push(lines[i].trim().slice(2));
        i += 1;
      }
      nodes.push(
        <blockquote
          key={`bq-${i}`}
          dir="auto"
          className="my-2.5 rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-white/[0.03] px-4 py-2.5 text-[14.5px] leading-relaxed text-[#4E5668] dark:text-[#D5D0C5]"
        >
          {quoteLines.map((ql, qIdx) => (
            <p key={qIdx} dir="auto">{renderInline(ql)}</p>
          ))}
        </blockquote>
      );
      continue;
    }

    if (line.startsWith("### ")) {
      nodes.push(
        <h4
          key={`h4-${i}`}
          dir="auto"
          className="pt-2 font-display text-[15px] font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA]"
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
          dir="auto"
          className="pt-2.5 font-display text-base font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA]"
        >
          {renderInline(headingText)}
        </h3>
      );
      i += 1;
      continue;
    }

    if (line.startsWith("- ") || line.startsWith("• ") || line.startsWith("* ")) {
      nodes.push(
        <div key={`ul-${i}`} dir="auto" className="flex items-start gap-3 pl-1">
          <span
            aria-hidden="true"
            className="mt-[11px] h-[2px] w-2 shrink-0 bg-[#2836D8] dark:bg-[#5B76FF]"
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
        <div key={`ol-${i}`} dir="auto" className="flex items-start gap-2.5 pl-1">
          <span className="font-mono text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF] tabular-nums mt-1 shrink-0">
            {numMatch[1]}
          </span>
          <span className="flex-1">{renderInline(numMatch[2])}</span>
        </div>
      );
      i += 1;
      continue;
    }

    nodes.push(<p key={`p-${i}`} dir="auto">{renderInline(line)}</p>);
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
    <div className="space-y-3 text-[15px] leading-[1.7] text-[#1E2538] dark:text-[#E5E7EB]">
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
