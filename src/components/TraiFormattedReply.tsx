'use client';

import React from 'react';

interface TraiFormattedReplyProps {
  text: string;
  compact?: boolean;
}

interface ColorTheme {
  row: string;
  badge: string;
  bulletText: string;
}

const LIST_COLOR_THEMES: ColorTheme[] = [
  {
    row: 'border-indigo-200/80 border-l-indigo-500 bg-indigo-50/80',
    badge: 'bg-[#4F46E5] text-white',
    bulletText: 'text-[#4F46E5]',
  },
  {
    row: 'border-emerald-200/80 border-l-emerald-500 bg-emerald-50/80',
    badge: 'bg-emerald-600 text-white',
    bulletText: 'text-emerald-700',
  },
  {
    row: 'border-amber-200/80 border-l-amber-500 bg-amber-50/80',
    badge: 'bg-amber-500 text-white',
    bulletText: 'text-amber-700',
  },
  {
    row: 'border-rose-200/80 border-l-rose-500 bg-rose-50/80',
    badge: 'bg-rose-500 text-white',
    bulletText: 'text-rose-700',
  },
  {
    row: 'border-sky-200/80 border-l-sky-500 bg-sky-50/80',
    badge: 'bg-sky-600 text-white',
    bulletText: 'text-sky-700',
  },
];

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-[#0F172A]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

type ParsedBlock =
  | { type: 'text'; value: string }
  | { type: 'heading'; value: string }
  | { type: 'item'; marker: string; isNumbered: boolean; value: string; colorIdx: number };

function parseTraiBlocks(rawText: string): ParsedBlock[] {
  // Normalize accidental single-line numbered lists (e.g. "...: 1. **A** ... 2. **B** ...")
  const normalized = rawText
    .replace(/:\s+(\d+\.)\s+/g, ':\n$1 ')
    .replace(/\s+(\d+\.)\s+(\*\*)/g, '\n$1 $2')
    .replace(/([:.!?])\s+•\s+/g, '$1\n• ');

  const rawLines = normalized.split('\n');
  const blocks: ParsedBlock[] = [];
  let itemColorCounter = 0;

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    // Standalone Day / Section heading like **Day 1 — ...**
    if (/^\*\*[^*]+\*\*$/.test(trimmed)) {
      blocks.push({ type: 'heading', value: trimmed.slice(2, -2) });
      continue;
    }

    const numberedMatch = /^(\d+)\.\s+(.*)$/.exec(trimmed);
    if (numberedMatch) {
      blocks.push({
        type: 'item',
        marker: numberedMatch[1],
        isNumbered: true,
        value: numberedMatch[2],
        colorIdx: itemColorCounter++,
      });
      continue;
    }

    const bulletMatch = /^[•\-]\s+(.*)$/.exec(trimmed);
    if (bulletMatch) {
      blocks.push({
        type: 'item',
        marker: String(itemColorCounter + 1),
        isNumbered: false,
        value: bulletMatch[1],
        colorIdx: itemColorCounter++,
      });
      continue;
    }

    blocks.push({ type: 'text', value: trimmed });
  }

  return blocks;
}

export default function TraiFormattedReply({
  text,
  compact = false,
}: TraiFormattedReplyProps) {
  const blocks = parseTraiBlocks(text);

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          return (
            <div
              key={index}
              className="mt-1 inline-flex items-center rounded-full bg-slate-900 px-3 py-0.5 text-[11px] font-bold tracking-tight text-white"
            >
              {block.value}
            </div>
          );
        }

        if (block.type === 'item') {
          const theme = LIST_COLOR_THEMES[block.colorIdx % LIST_COLOR_THEMES.length];
          return (
            <div
              key={index}
              className={`flex items-start gap-2.5 rounded-xl border border-l-4 ${theme.row} ${
                compact ? 'px-2.5 py-2 text-[12px]' : 'px-3.5 py-2.5 text-[13px]'
              } leading-snug text-slate-700 shadow-2xs`}
            >
              <span
                className={`mt-0.5 flex shrink-0 items-center justify-center rounded-full font-extrabold shadow-2xs ${theme.badge} ${
                  compact ? 'h-4.5 w-4.5 text-[10px]' : 'h-5 w-5 text-[11px]'
                }`}
              >
                {block.isNumbered ? block.marker : block.colorIdx + 1}
              </span>
              <div className="min-w-0 flex-1">{renderInlineBold(block.value)}</div>
            </div>
          );
        }

        return (
          <p
            key={index}
            className={`${
              compact ? 'text-[12.5px]' : 'text-[13px]'
            } font-medium leading-relaxed text-slate-700`}
          >
            {renderInlineBold(block.value)}
          </p>
        );
      })}
    </div>
  );
}
