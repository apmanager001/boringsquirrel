// Markdown + directives -> React. Copied from content-service/src/lib/render.tsx
// (keep the copies the same). The same file is copied into each site
// (localemichigan src/lib/content/render.tsx, boringsquirrel lib/content/render.tsx);
// each site passes its own components for its directives.
//
//   renderMarkdown(post.body, {
//     directives: { listing: ListingCard },   // ::listing{type="parks" slug="x"} -> <ListingCard type="parks" slug="x" />
//     components: { a: SiteLink },            // optional overrides for plain elements
//     highlightMarkers: true,                 // drafts: wrap [CHECK: ...] notes in <mark class="editor-marker">
//   })
//
// A directive the site does not list is shown as written (the content
// service's dashboard reports it as an error).

import type { ComponentType, ReactNode } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { toJsxRuntime, type Components } from "hast-util-to-jsx-runtime";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkDirective from "remark-directive";
import remarkRehype from "remark-rehype";
import { SKIP, visit } from "unist-util-visit";
import type { Root } from "mdast";
import type { Position } from "unist";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DirectiveComponent = ComponentType<any>;

export type RenderOptions = {
  directives?: Record<string, DirectiveComponent>;
  components?: Partial<Components>;
  highlightMarkers?: boolean;
};

const MARKER = /\[(YOUR TIP|CHECK|TODO)\b[^\]]*\]/g;
const DIRECTIVES = new Set(["containerDirective", "leafDirective", "textDirective"]);

type AnyNode = {
  type: string;
  name?: string;
  value?: string;
  attributes?: Record<string, string | null | undefined> | null;
  children?: AnyNode[];
  data?: Record<string, unknown>;
  position?: Position;
};

function directives({ names, source }: { names: string[]; source: string }) {
  return (tree: Root) => {
    visit(tree as unknown as AnyNode, (node: AnyNode, index, parent: AnyNode | undefined) => {
      if (!DIRECTIVES.has(node.type)) return;
      if (names.includes(node.name!)) {
        const props = Object.fromEntries(Object.entries(node.attributes || {}).filter(([, v]) => v != null));
        node.data = { hName: `directive-${node.name}`, hProperties: props };
        if (node.type === "containerDirective") {
          // A [label] on a container becomes its first paragraph; it is not content.
          node.children = (node.children || []).filter((c) => !(c.data as { directiveLabel?: boolean } | undefined)?.directiveLabel);
        }
        return;
      }
      if (!parent || index === undefined) return;
      const written = source.slice(node.position?.start.offset ?? 0, node.position?.end.offset ?? 0);
      const text = { type: "text", value: written };
      parent.children!.splice(index, 1, node.type === "textDirective" ? text : { type: "paragraph", children: [text] });
      return [SKIP, index + 1];
    });
  };
}

function markers() {
  return (tree: Root) => {
    visit(tree as unknown as AnyNode, "text", (node: AnyNode, index, parent: AnyNode | undefined) => {
      if (!parent || index === undefined || !MARKER.test(node.value!)) return;
      MARKER.lastIndex = 0;
      const parts: AnyNode[] = [];
      let last = 0;
      for (const m of node.value!.matchAll(MARKER)) {
        if (m.index! > last) parts.push({ type: "text", value: node.value!.slice(last, m.index) });
        parts.push({ type: "editorMarker", data: { hName: "mark", hProperties: { className: ["editor-marker"] } }, children: [{ type: "text", value: m[0] }] });
        last = m.index! + m[0].length;
      }
      if (last < node.value!.length) parts.push({ type: "text", value: node.value!.slice(last) });
      parent.children!.splice(index, 1, ...parts);
      return [SKIP, index + parts.length];
    });
  };
}

export function renderMarkdown(md: string, options: RenderOptions = {}): ReactNode {
  const names = Object.keys(options.directives || {});
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkDirective)
    .use(directives, { names, source: md })
    .use(options.highlightMarkers ? markers : () => undefined)
    .use(remarkRehype);
  const hast = processor.runSync(processor.parse(md));
  const components = {
    ...options.components,
    ...Object.fromEntries(names.map((n) => [`directive-${n}`, options.directives![n]])),
  } as Components;
  return toJsxRuntime(hast, { Fragment, jsx, jsxs, components });
}

/** Links to /<type>/<slug> pages in the text, e.g. to put them on a map. */
export function internalLinks(md: string): string[] {
  return [...md.matchAll(/\]\((\/[^)\s#?]+)/g)].map((m) => m[1]);
}
