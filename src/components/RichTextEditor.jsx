import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { marked } from 'marked';
import TurndownService from 'turndown';
import {
  Bold,
  Italic,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Link2,
  Unlink,
  ImagePlus,
  Undo2,
  Redo2,
  Loader2,
} from 'lucide-react';

function createTurndown() {
  const td = new TurndownService({
    headingStyle: 'atx',
    bulletListMarker: '*',
    codeBlockStyle: 'fenced',
  });
  return td;
}

function ToolbarButton({ active, onClick, disabled, label, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={`p-2 rounded-lg text-sm transition-colors disabled:opacity-40 ${
        active
          ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300'
          : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
      }`}
    >
      {children}
    </button>
  );
}

export default function RichTextEditor({
  postKey,
  value,
  onChange,
  onUploadImage,
  localPreviewMap = {},
}) {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [linkInputOpen, setLinkInputOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');

  const turndown = useMemo(() => createTurndown(), []);

  function resolvePreviewHtml(markdown) {
    let html = marked.parse(markdown || '');
    for (const [assetPath, dataUrl] of Object.entries(localPreviewMap)) {
      html = html.split(`src="${assetPath}"`).join(`src="${dataUrl}" data-asset-path="${assetPath}"`);
    }
    return html;
  }

  function restoreAssetPathsInHtml(html) {
    let cleanHtml = html;
    for (const [assetPath, dataUrl] of Object.entries(localPreviewMap)) {
      cleanHtml = cleanHtml.split(dataUrl).join(assetPath);
    }
    return cleanHtml;
  }

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Image.configure({
        inline: false,
        allowBase64: true,
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          rel: 'noopener noreferrer',
          target: '_blank',
        },
      }),
      Placeholder.configure({
        placeholder:
          'Start writing your WOPEDE story here... Use the toolbar above for headings, lists, links, or click Insert Image to add photos.',
      }),
    ],
    content: resolvePreviewHtml(value),
    onUpdate: ({ editor: ed }) => {
      const cleanHtml = restoreAssetPathsInHtml(ed.getHTML());
      const markdown = turndown.turndown(cleanHtml);
      onChange(markdown);
    },
  });

  // Sync editor content only when switching to a different post
  useEffect(() => {
    if (!editor) return;
    editor.commands.setContent(resolvePreviewHtml(value), false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postKey, editor]);

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file || !editor) return;
    setUploading(true);
    try {
      const result = await onUploadImage(file);
      if (result?.previewUrl || result?.url) {
        editor
          .chain()
          .focus()
          .setImage({
            src: result.previewUrl || result.url,
            alt: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '),
          })
          .run();
      }
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function handleApplyLink(e) {
    e.preventDefault();
    if (!editor) return;
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().unsetLink().run();
    } else {
      const href = /^https?:\/\//i.test(trimmed) || trimmed.startsWith('/') ? trimmed : `https://${trimmed}`;
      editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
    }
    setLinkUrl('');
    setLinkInputOpen(false);
  }

  const wordCount = useMemo(() => {
    if (!value) return 0;
    return value.trim().split(/\s+/).filter(Boolean).length;
  }, [value]);

  const readTime = Math.max(1, Math.ceil(wordCount / 200));

  if (!editor) return null;

  return (
    <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 overflow-hidden shadow-xs">
      {/* Sticky Formatting Toolbar */}
      <div className="sticky top-16 z-20 bg-gray-50/95 dark:bg-gray-800/95 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 px-3 py-2 flex flex-wrap items-center gap-1">
        <ToolbarButton
          label="Heading 1"
          active={editor.isActive('heading', { level: 1 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        >
          <Heading1 className="w-4 h-4" />
        </ToolbarButton>

        <ToolbarButton
          label="Heading 2"
          active={editor.isActive('heading', { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 className="w-4 h-4" />
        </ToolbarButton>

        <ToolbarButton
          label="Heading 3"
          active={editor.isActive('heading', { level: 3 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          <Heading3 className="w-4 h-4" />
        </ToolbarButton>

        <div className="w-px h-5 bg-gray-300 dark:bg-gray-600 mx-1" />

        <ToolbarButton
          label="Bold"
          active={editor.isActive('bold')}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className="w-4 h-4" />
        </ToolbarButton>

        <ToolbarButton
          label="Italic"
          active={editor.isActive('italic')}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className="w-4 h-4" />
        </ToolbarButton>

        <ToolbarButton
          label="Strikethrough"
          active={editor.isActive('strike')}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        >
          <Strikethrough className="w-4 h-4" />
        </ToolbarButton>

        <div className="w-px h-5 bg-gray-300 dark:bg-gray-600 mx-1" />

        <ToolbarButton
          label="Bullet List"
          active={editor.isActive('bulletList')}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List className="w-4 h-4" />
        </ToolbarButton>

        <ToolbarButton
          label="Numbered List"
          active={editor.isActive('orderedList')}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="w-4 h-4" />
        </ToolbarButton>

        <ToolbarButton
          label="Quote"
          active={editor.isActive('blockquote')}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="w-4 h-4" />
        </ToolbarButton>

        <div className="w-px h-5 bg-gray-300 dark:bg-gray-600 mx-1" />

        <ToolbarButton
          label="Add Link"
          active={editor.isActive('link') || linkInputOpen}
          onClick={() => {
            const existing = editor.getAttributes('link').href || '';
            setLinkUrl(existing);
            setLinkInputOpen((prev) => !prev);
          }}
        >
          <Link2 className="w-4 h-4" />
        </ToolbarButton>

        {editor.isActive('link') && (
          <ToolbarButton
            label="Remove Link"
            onClick={() => editor.chain().focus().unsetLink().run()}
          >
            <Unlink className="w-4 h-4" />
          </ToolbarButton>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 ml-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs disabled:opacity-60 transition-colors"
        >
          {uploading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <ImagePlus className="w-3.5 h-3.5" />
          )}
          <span>{uploading ? 'Uploading...' : 'Insert Image'}</span>
        </button>

        <div className="ml-auto flex items-center space-x-1">
          <ToolbarButton
            label="Undo"
            disabled={!editor.can().undo()}
            onClick={() => editor.chain().focus().undo().run()}
          >
            <Undo2 className="w-4 h-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Redo"
            disabled={!editor.can().redo()}
            onClick={() => editor.chain().focus().redo().run()}
          >
            <Redo2 className="w-4 h-4" />
          </ToolbarButton>
        </div>
      </div>

      {/* Inline Link Bar */}
      {linkInputOpen && (
        <div className="bg-blue-50/70 dark:bg-gray-800 border-b border-blue-100 dark:border-gray-700 px-4 py-2.5 flex flex-wrap items-center gap-2">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://www.wopedecbo.org/programs"
            className="flex-1 min-w-[220px] px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="button"
            onClick={handleApplyLink}
            className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
          >
            Apply Link
          </button>
          <button
            type="button"
            onClick={() => setLinkInputOpen(false)}
            className="px-3 py-1.5 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 text-xs font-semibold"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Visual WYSIWYG Canvas */}
      <div className="px-6 py-5 text-gray-800 dark:text-gray-100 text-base">
        <EditorContent editor={editor} />
      </div>

      {/* Editor Footer Metrics */}
      <div className="bg-gray-50 dark:bg-gray-800/70 border-t border-gray-100 dark:border-gray-700 px-4 py-2 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
        <span>Visual Rich Text Editor — changes sync automatically</span>
        <span>
          {wordCount} words · {readTime} min read
        </span>
      </div>
    </div>
  );
}
