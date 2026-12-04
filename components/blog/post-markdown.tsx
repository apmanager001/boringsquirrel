import type { ReactNode } from "react";
import { Callout } from "@/components/mdx/callout";
import { HoverTips } from "@/components/mdx/hoverTips";
import { renderMarkdown } from "@/lib/content/render";
import { MdxBlockquote, MdxImage, MdxLink } from "@/mdx-components";

// A post from the content service: Markdown with directives.
//   :::callout{title="North star"} ... :::      -> <Callout>
//   :tip[**Sudoku**]{title="Sudoku" text="..."} -> <HoverTips>

type TipProps = {
  text: string;
  title?: string;
  align?: "start" | "center" | "end";
  children?: ReactNode;
};

function Tip({ text, title, align, children }: TipProps) {
  return (
    <HoverTips content={text} title={title} align={align}>
      {children}
    </HoverTips>
  );
}

export function PostMarkdown({ markdown }: { markdown: string }) {
  return (
    <>
      {renderMarkdown(markdown, {
        directives: { callout: Callout, tip: Tip },
        components: { a: MdxLink, img: MdxImage, blockquote: MdxBlockquote },
      })}
    </>
  );
}
