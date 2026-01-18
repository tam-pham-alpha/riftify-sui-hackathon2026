"use client";

import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";
import { Block, BlockNoteEditor as BlockNoteEditorType } from "@blocknote/core";
import "@blocknote/core/fonts/inter.css";
import "@blocknote/mantine/style.css";
import { useEffect, useRef, useCallback } from "react";
import { MantineProvider } from "@mantine/core";

interface BlockNoteEditorProps {
  onChange?: (blocks: Block[]) => void;
  editable?: boolean;
  initialContent?: Block[];
}

export function BlockNoteEditor({
  onChange,
  editable = true,
  initialContent,
}: BlockNoteEditorProps) {
  const initialContentRef = useRef(initialContent);
  const hasInitialized = useRef(false);

  // Convert file to base64 data URL (no Walrus upload - will be zipped with content)
  const uploadFile = useCallback(async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => {
        const dataUrl = reader.result as string;
        console.log(
          "[BlockNote] Image converted to base64, size:",
          dataUrl.length
        );
        resolve(dataUrl);
      };

      reader.onerror = () => {
        console.error("[BlockNote] Failed to read file");
        reject(new Error("Failed to read image file"));
      };

      reader.readAsDataURL(file);
    });
  }, []);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const editor: BlockNoteEditorType = useCreateBlockNote({
    initialContent: initialContentRef.current?.length
      ? (initialContentRef.current as any)
      : ([
          { type: "paragraph", content: "" },
          { type: "paragraph", content: "" },
          { type: "paragraph", content: "" },
          { type: "paragraph", content: "" },
          { type: "paragraph", content: "" },
        ] as any),
    uploadFile,
  });

  // Handle content changes
  useEffect(() => {
    if (!onChange) return;

    const handleChange = () => {
      onChange(editor.document as Block[]);
    };

    editor.onEditorContentChange(handleChange);
  }, [editor, onChange]);

  // Set initial content when it changes (for edit mode)
  useEffect(() => {
    if (
      initialContent &&
      initialContent.length > 0 &&
      !hasInitialized.current
    ) {
      hasInitialized.current = true;
      editor.replaceBlocks(
        editor.document,
        initialContent as Parameters<typeof editor.replaceBlocks>[1]
      );
    }
  }, [editor, initialContent]);

  return (
    <MantineProvider forceColorScheme="light">
      <div className="min-h-[300px]" data-mantine-color-scheme="light">
        <BlockNoteView
          editor={editor}
          editable={editable}
          theme="light"
          className="blocknote-editor"
        />
      </div>
    </MantineProvider>
  );
}
