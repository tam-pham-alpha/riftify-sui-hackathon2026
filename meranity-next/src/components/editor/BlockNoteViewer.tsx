"use client";

import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";
import { Block, BlockNoteEditor } from "@blocknote/core";
import "@blocknote/core/fonts/inter.css";
import "@blocknote/mantine/style.css";
import { useEffect, useRef } from "react";

interface BlockNoteViewerProps {
  content: Block[];
}

export function BlockNoteViewer({ content }: BlockNoteViewerProps) {
  const contentRef = useRef(content);
  const hasInitialized = useRef(false);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const editor: BlockNoteEditor = useCreateBlockNote({
    initialContent: contentRef.current?.length
      ? (contentRef.current as any)
      : undefined,
  });

  // Update content when it changes
  useEffect(() => {
    if (content && content.length > 0 && !hasInitialized.current) {
      hasInitialized.current = true;
      editor.replaceBlocks(
        editor.document,
        content as Parameters<typeof editor.replaceBlocks>[1]
      );
    }
  }, [editor, content]);

  return (
    <div className="blocknote-viewer">
      <BlockNoteView editor={editor} editable={false} theme="light" />
    </div>
  );
}
