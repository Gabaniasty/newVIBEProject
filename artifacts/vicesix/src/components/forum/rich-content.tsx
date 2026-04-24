import { useMemo } from "react";
import { renderMarkdownToHtml } from "@/lib/markdown";

type Props = {
  body: string;
  className?: string;
};

export default function RichContent({ body, className = "" }: Props) {
  const html = useMemo(() => renderMarkdownToHtml(body), [body]);
  return (
    <div
      className={`rich-content ${className}`}
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
