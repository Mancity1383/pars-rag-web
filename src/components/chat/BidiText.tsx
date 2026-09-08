import { Fragment, type ReactNode } from "react";

const ATOM =
  String.raw`(?:[A-Za-z0-9]+(?:[._:/#-][A-Za-z0-9]+)*|\d+(?:[.,]\d+)?)`;
const OPERATOR = String.raw`(?:[-+−×*/=<>≤≥])`;
const MATH_EXPRESSION = String.raw`${ATOM}(?:[ \t]*${OPERATOR}[ \t]*${ATOM})+`;
const TECHNICAL_TOKEN =
  String.raw`(?:[A-Za-z]+\d+[A-Za-z0-9._:/#-]*|\d+[A-Za-z]+[A-Za-z0-9._:/#-]*|[A-Za-z0-9]+(?:[._:/#-][A-Za-z0-9]+)+)`;
const LTR_FRAGMENT = new RegExp(
  String.raw`\(${MATH_EXPRESSION}\)|${MATH_EXPRESSION}|${TECHNICAL_TOKEN}`,
  "g",
);

interface BidiTextProps {
  text: string;
}

/**
 * Preserve the natural paragraph direction while isolating technical tokens
 * and arithmetic. Without isolation, the Unicode bidi algorithm can render
 * `1500 - 1420` as `1420 - 1500` inside a Persian paragraph.
 */
export function BidiText({ text }: BidiTextProps) {
  const parts: ReactNode[] = [];
  let cursor = 0;

  for (const match of text.matchAll(LTR_FRAGMENT)) {
    const start = match.index;
    if (start > cursor) {
      parts.push(text.slice(cursor, start));
    }
    parts.push(
      <bdi dir="ltr" key={`${start}-${match[0]}`}>
        {match[0]}
      </bdi>,
    );
    cursor = start + match[0].length;
  }

  if (cursor < text.length) {
    parts.push(text.slice(cursor));
  }

  return (
    <span dir="auto" style={{ unicodeBidi: "plaintext" }}>
      {parts.map((part, index) => (
        <Fragment key={index}>{part}</Fragment>
      ))}
    </span>
  );
}
