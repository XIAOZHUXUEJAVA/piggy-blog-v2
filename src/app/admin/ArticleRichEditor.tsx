'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Editor } from '@tiptap/core';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { DragHandle as DragHandleReact } from '@tiptap/extension-drag-handle-react';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { TableKit } from '@tiptap/extension-table';
import { Markdown } from '@tiptap/markdown';
import { hasUnsupportedVisualSyntax } from '../../../scripts/mdx/editor-compatibility.mjs';
import {
  Bold, Check, Code2, Download, Heading1, Heading2, Heading3, ImagePlus, Italic, Link2,
  List, ListOrdered, Quote, Redo2, RotateCcw, Strikethrough, Table2, Trash2, Underline, X,
  GripVertical, Plus,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import styles from './ArticleEditor.module.css';
import type { PendingArticleImage } from './pending-article-image';
import ResizableArticleImage from './resizable-article-image';

type EditorMode = 'visual' | 'source' | 'preview';
type BubblePosition = { top: number; left: number };
type SlashState = BubblePosition & { from: number; query: string };

type Props = {
  value: string;
  mode: EditorMode;
  onModeChange: (mode: EditorMode) => void;
  onChange: (value: string) => void;
  pendingImages: PendingArticleImage[];
  onPendingImage: (image: PendingArticleImage) => void;
  disabled: boolean;
  slug: string;
  locale: string;
};

function resolvePendingImages(markdown: string, images: PendingArticleImage[]) {
  return images.reduce((text, image) => text.split('pending-image:' + image.id).join(image.url), markdown);
}

function storePendingImages(markdown: string, images: PendingArticleImage[]) {
  return images.reduce((text, image) => text.split(image.url).join('pending-image:' + image.id), markdown);
}

type SlashItem = {
  id: string;
  label: string;
  description: string;
  icon: typeof Heading1;
  run: (editor: Editor) => void;
};

function ToolButton({
  label, active = false, disabled = false, onClick, children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button type="button" title={label} aria-label={label} aria-pressed={active} disabled={disabled}
      onMouseDown={(event) => event.preventDefault()} onClick={onClick}>
      {children}
    </button>
  );
}

export default function ArticleRichEditor({
  value, mode, onModeChange, onChange, pendingImages, onPendingImage, disabled,
}: Props) {
  const t = useTranslations('Admin.editor');
  const errors = useTranslations('Admin.errors');
  const rootRef = useRef<HTMLDivElement>(null);
  const lastValue = useRef(value);
  const pendingImagesRef = useRef(pendingImages);
  const [bubble, setBubble] = useState<BubblePosition | null>(null);
  const [slash, setSlash] = useState<SlashState | null>(null);
  const [slashIndex, setSlashIndex] = useState(0);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkValue, setLinkValue] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [replacingImage, setReplacingImage] = useState(false);
  const [dragTarget, setDragTarget] = useState<{ pos: number; node: import('@tiptap/pm/model').Node } | null>(null);
  const [dragMenuOpen, setDragMenuOpen] = useState(false);

  const extensions = useMemo(() => [
    StarterKit,
    TaskList,
    TaskItem.configure({ nested: true }),
    TableKit.configure({ table: { resizable: true } }),
    ResizableArticleImage.configure({
      allowBase64: false,
      resize: {
        enabled: true,
        directions: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
        minWidth: 80,
        minHeight: 80,
        alwaysPreserveAspectRatio: true,
      },
    }),
    Placeholder.configure({ placeholder: t('bodyPlaceholder') }),
    Markdown,
  ], [t]);

  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions,
    content: resolvePendingImages(value, pendingImages),
    contentType: 'markdown',
    onUpdate: ({ editor: current }) => {
      const next = storePendingImages(current.getMarkdown(), pendingImagesRef.current);
      lastValue.current = next;
      onChange(next);
      syncOverlays(current);
    },
  });

  const slashItems: SlashItem[] = [
    { id: 'paragraph', label: t('paragraph'), description: t('paragraphDescription'), icon: Code2, run: (e) => e.chain().focus().setParagraph().run() },
    { id: 'heading1', label: t('heading1'), description: t('headingDescription'), icon: Heading1, run: (e) => e.chain().focus().toggleHeading({ level: 1 }).run() },
    { id: 'heading2', label: t('heading2'), description: t('headingDescription'), icon: Heading2, run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run() },
    { id: 'heading3', label: t('heading3'), description: t('headingDescription'), icon: Heading3, run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run() },
    { id: 'bulletList', label: t('bulletList'), description: t('listDescription'), icon: List, run: (e) => e.chain().focus().toggleBulletList().run() },
    { id: 'orderedList', label: t('orderedList'), description: t('listDescription'), icon: ListOrdered, run: (e) => e.chain().focus().toggleOrderedList().run() },
    { id: 'taskList', label: t('taskList'), description: t('listDescription'), icon: Check, run: (e) => e.chain().focus().toggleTaskList().run() },
    { id: 'blockquote', label: t('blockquote'), description: t('blockquoteDescription'), icon: Quote, run: (e) => e.chain().focus().toggleBlockquote().run() },
    { id: 'codeBlock', label: t('codeBlock'), description: t('codeDescription'), icon: Code2, run: (e) => e.chain().focus().toggleCodeBlock().run() },
    { id: 'table', label: t('table'), description: t('tableDescription'), icon: Table2, run: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
    { id: 'image', label: t('image'), description: t('imageDescription'), icon: ImagePlus, run: () => document.getElementById('article-image-upload')?.click() },
  ];

  const filteredSlashItems: SlashItem[] = [];
  for (const item of slashItems) {
    if (!slash?.query || `${item.label} ${item.id}`.toLowerCase().includes(slash.query.toLowerCase())) {
      filteredSlashItems.push(item);
    }
  }

  const syncOverlays = useCallback((current: Editor = editor as Editor) => {
    if (!current || !rootRef.current) return;
    const { selection } = current.state;
    const rootRect = rootRef.current.getBoundingClientRect();
    const activeImage = current.isActive('image');

    if ((!selection.empty || activeImage) && current.view.hasFocus()) {
      const start = current.view.coordsAtPos(selection.from);
      const end = current.view.coordsAtPos(selection.to);
      setBubble({
        top: Math.max(8, start.top - rootRect.top - 48),
        left: Math.max(8, ((start.left + end.right) / 2) - rootRect.left),
      });
    } else {
      setBubble(null);
      setLinkOpen(false);
    }

    if (selection.empty && !activeImage) {
      const parent = selection.$from.parent;
      const before = parent.textContent.slice(0, selection.$from.parentOffset);
      const match = /(?:^|\s)\/([\w-]*)$/.exec(before);
      if (match) {
        const start = current.view.coordsAtPos(selection.from);
        const from = selection.from - match[0].length + (match[0].startsWith(' ') ? 1 : 0);
        setSlash({
          from,
          query: match[1] ?? '',
          top: start.bottom - rootRect.top + 8,
          left: Math.max(8, start.left - rootRect.left),
        });
        return;
      }
    }
    setSlash(null);
  }, [editor]);

  useEffect(() => {
    pendingImagesRef.current = pendingImages;
  }, [pendingImages]);

  useEffect(() => {
    if (!editor) return;
    // Changing availability must not serialize the previous article into the new draft.
    editor.setEditable(!disabled, false);
    const update = () => syncOverlays(editor);
    const blur = () => window.setTimeout(() => {
      if (!rootRef.current?.contains(document.activeElement)) {
        setBubble(null);
        setSlash(null);
      }
    }, 120);
    editor.on('selectionUpdate', update);
    editor.on('focus', update);
    editor.on('blur', blur);
    return () => {
      editor.off('selectionUpdate', update);
      editor.off('focus', update);
      editor.off('blur', blur);
    };
  }, [disabled, editor, syncOverlays]);

  useEffect(() => {
    if (!editor || value === lastValue.current) return;
    lastValue.current = value;
    editor.commands.setContent(resolvePendingImages(value, pendingImagesRef.current), { contentType: 'markdown', emitUpdate: false });
    if (hasUnsupportedVisualSyntax(value)) onModeChange('source');
  }, [editor, value, onModeChange]);

  function chooseSlash(item: SlashItem) {
    if (!editor || !slash) return;
    editor.chain().focus().deleteRange({ from: slash.from, to: editor.state.selection.from }).run();
    item.run(editor);
    setSlash(null);
  }

  function applyLink() {
    if (!editor || !linkValue.trim()) return;
    const chain = editor.chain().focus().extendMarkRange('link').setLink({ href: linkValue.trim() });
    if (editor.state.selection.empty) chain.insertContent({ type: 'text', text: linkValue.trim() });
    chain.run();
    setLinkOpen(false);
  }

  function toggleLink() {
    if (!editor) return;
    if (editor.isActive('link')) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      setLinkOpen(false);
      return;
    }
    setLinkValue(editor.getAttributes('link').href ?? '');
    setLinkOpen(true);
  }

  async function uploadImage(file?: File) {
    if (!file || !editor) return;
    if (!/^image\/(avif|gif|jpeg|png|webp)$/.test(file.type)) {
      setUploadError(errors('invalidImageType'));
      setReplacingImage(false);
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setUploadError(errors('imageTooLarge'));
      setReplacingImage(false);
      return;
    }
    setUploadError('');
    const image: PendingArticleImage = { id: crypto.randomUUID(), url: URL.createObjectURL(file), file };
    pendingImagesRef.current = [...pendingImagesRef.current, image];
    onPendingImage(image);
    const chain = editor.chain().focus();
    if (replacingImage) chain.deleteSelection();
    chain.setImage({ src: image.url, alt: file.name.replace(/\.[^.]+$/, '') }).run();
    setReplacingImage(false);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (!slash) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setSlash(null);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      setSlashIndex((index) => Math.min(index + 1, Math.max(0, filteredSlashItems.length - 1)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setSlashIndex((index) => Math.max(0, index - 1));
    } else if (event.key === 'Enter' && filteredSlashItems[slashIndex]) {
      event.preventDefault();
      chooseSlash(filteredSlashItems[slashIndex]);
    }
  }

  function handlePaste(event: React.ClipboardEvent<HTMLDivElement>) {
    const file = Array.from(event.clipboardData.files).find((item) => item.type.startsWith('image/'));
    if (file) {
      event.preventDefault();
      void uploadImage(file);
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    const file = Array.from(event.dataTransfer.files).find((item) => item.type.startsWith('image/'));
    if (file) {
      event.preventDefault();
      void uploadImage(file);
    }
  }

  function insertBlockAfterTarget() {
    if (!editor || !dragTarget) return;
    const pos = dragTarget.pos + dragTarget.node.nodeSize;
    editor.chain().focus().insertContentAt(pos, { type: 'paragraph' }).setTextSelection(pos + 1).run();
    setDragMenuOpen(false);
  }

  function duplicateTarget() {
    if (!editor || !dragTarget) return;
    const pos = dragTarget.pos + dragTarget.node.nodeSize;
    editor.chain().focus().insertContentAt(pos, dragTarget.node.toJSON()).run();
    setDragMenuOpen(false);
  }

  function deleteTarget() {
    if (!editor || !dragTarget) return;
    editor.chain().focus().deleteRange({ from: dragTarget.pos, to: dragTarget.pos + dragTarget.node.nodeSize }).run();
    setDragMenuOpen(false);
  }

  const advanced = hasUnsupportedVisualSyntax(value);
  const activeImage = editor?.isActive('image') === true;

  return (
    <div ref={rootRef} className={styles.richEditor} translate="no">
      <input id="article-image-upload" className="sr-only" type="file" accept="image/*" disabled={disabled || advanced}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file) void uploadImage(file);
          else setReplacingImage(false);
          event.currentTarget.value = '';
        }} />
      <div className={styles.editorToolbar} role="toolbar" aria-label={t('formattingToolbar')}>
        <div className={styles.toolbarGroup}>
          <ToolButton label={t('undo')} disabled={disabled || advanced || !editor?.can().undo()} onClick={() => editor?.chain().focus().undo().run()}><RotateCcw size={15} aria-hidden="true" /></ToolButton>
          <ToolButton label={t('redo')} disabled={disabled || advanced || !editor?.can().redo()} onClick={() => editor?.chain().focus().redo().run()}><Redo2 size={15} aria-hidden="true" /></ToolButton>
        </div>
        <div className={styles.toolbarGroup}>
          <ToolButton label={t('heading1')} active={editor?.isActive('heading', { level: 1 })} disabled={disabled || advanced || !editor} onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}><Heading1 size={16} aria-hidden="true" /></ToolButton>
          <ToolButton label={t('heading2')} active={editor?.isActive('heading', { level: 2 })} disabled={disabled || advanced || !editor} onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 size={16} aria-hidden="true" /></ToolButton>
          <ToolButton label={t('heading3')} active={editor?.isActive('heading', { level: 3 })} disabled={disabled || advanced || !editor} onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}><Heading3 size={16} aria-hidden="true" /></ToolButton>
        </div>
        <div className={styles.toolbarGroup}>
          <ToolButton label={t('bulletList')} active={editor?.isActive('bulletList')} disabled={disabled || advanced || !editor} onClick={() => editor?.chain().focus().toggleBulletList().run()}><List size={16} aria-hidden="true" /></ToolButton>
          <ToolButton label={t('orderedList')} active={editor?.isActive('orderedList')} disabled={disabled || advanced || !editor} onClick={() => editor?.chain().focus().toggleOrderedList().run()}><ListOrdered size={16} aria-hidden="true" /></ToolButton>
          <ToolButton label={t('taskList')} active={editor?.isActive('taskList')} disabled={disabled || advanced || !editor} onClick={() => editor?.chain().focus().toggleTaskList().run()}><Check size={16} aria-hidden="true" /></ToolButton>
          <ToolButton label={t('blockquote')} active={editor?.isActive('blockquote')} disabled={disabled || advanced || !editor} onClick={() => editor?.chain().focus().toggleBlockquote().run()}><Quote size={16} aria-hidden="true" /></ToolButton>
          <ToolButton label={t('codeBlock')} active={editor?.isActive('codeBlock')} disabled={disabled || advanced || !editor} onClick={() => editor?.chain().focus().toggleCodeBlock().run()}><Code2 size={16} aria-hidden="true" /></ToolButton>
        </div>
        <div className={styles.toolbarGroup}>
          <ToolButton label={t('bold')} active={editor?.isActive('bold')} disabled={disabled || advanced || !editor} onClick={() => editor?.chain().focus().toggleBold().run()}><Bold size={15} aria-hidden="true" /></ToolButton>
          <ToolButton label={t('italic')} active={editor?.isActive('italic')} disabled={disabled || advanced || !editor} onClick={() => editor?.chain().focus().toggleItalic().run()}><Italic size={15} aria-hidden="true" /></ToolButton>
          <ToolButton label={t('underline')} active={editor?.isActive('underline')} disabled={disabled || advanced || !editor} onClick={() => editor?.chain().focus().toggleUnderline().run()}><Underline size={15} aria-hidden="true" /></ToolButton>
          <ToolButton label={t('strike')} active={editor?.isActive('strike')} disabled={disabled || advanced || !editor} onClick={() => editor?.chain().focus().toggleStrike().run()}><Strikethrough size={15} aria-hidden="true" /></ToolButton>
          <ToolButton label={t('inlineCode')} active={editor?.isActive('code')} disabled={disabled || advanced || !editor} onClick={() => editor?.chain().focus().toggleCode().run()}><Code2 size={15} aria-hidden="true" /></ToolButton>
          <ToolButton label={t('link')} active={editor?.isActive('link')} disabled={disabled || advanced || !editor} onClick={toggleLink}><Link2 size={15} aria-hidden="true" /></ToolButton>
          <ToolButton label={t('image')} disabled={disabled || advanced} onClick={() => document.getElementById('article-image-upload')?.click()}><ImagePlus size={16} aria-hidden="true" /></ToolButton>
        </div>
      </div>
      {uploadError && <p className={styles.editorErrorLine} role="alert">{uploadError}</p>}
      {advanced && <p className={styles.editorWarning} role="status">{t('advancedMdxWarning')}</p>}
      {mode === 'source' ? (
        <textarea className={`${styles.control} ${styles.sourceBody}`} value={value} disabled={disabled} aria-label={t('source')}
          onChange={(event) => { lastValue.current = event.target.value; onChange(event.target.value); }} />
      ) : (
        <>
          <EditorContent editor={editor} className={styles.richEditorContent} onKeyDown={handleKeyDown}
            onPaste={handlePaste} onDrop={handleDrop} />
          {editor && <DragHandleReact editor={editor} nested className={styles.dragHandle}
            onNodeChange={({ node, pos }) => {
              const next = node ? { node, pos } : null;
              setDragTarget((current) => current?.pos === next?.pos && current?.node === next?.node ? current : next);
            }}>
            <button type="button" aria-label={t('insertBlock')} title={t('insertBlock')}
              onClick={insertBlockAfterTarget}><Plus size={15} aria-hidden="true" /></button>
            <button type="button" aria-label={t('blockActions')} title={t('blockActions')}
              onClick={() => setDragMenuOpen((open) => !open)}><GripVertical size={16} aria-hidden="true" /></button>
            {dragMenuOpen && dragTarget && <div className={styles.dragMenu} role="menu"
              onMouseDown={(event) => event.preventDefault()}>
              <button type="button" role="menuitem" onClick={insertBlockAfterTarget}><Plus size={14} aria-hidden="true" />{t('insertBlock')}</button>
              <button type="button" role="menuitem" onClick={duplicateTarget}><Code2 size={14} aria-hidden="true" />{t('duplicateBlock')}</button>
              <button type="button" role="menuitem" onClick={deleteTarget}><Trash2 size={14} aria-hidden="true" />{t('deleteBlock')}</button>
            </div>}
          </DragHandleReact>}
          {bubble && editor && (
            <div className={styles.bubbleToolbar} style={{ top: bubble.top, left: bubble.left }} role="toolbar">
              {activeImage ? (
                <>
                  <ToolButton label={t('replaceImage')} onClick={() => {
                    setReplacingImage(true);
                    document.getElementById('article-image-upload')?.click();
                  }}><ImagePlus size={15} aria-hidden="true" /></ToolButton>
                  <ToolButton label={t('download')} onClick={() => window.open(editor.getAttributes('image').src as string, '_blank', 'noopener,noreferrer')}><Download size={15} aria-hidden="true" /></ToolButton>
                  <ToolButton label={t('delete')} onClick={() => editor.chain().focus().deleteSelection().run()}><Trash2 size={15} aria-hidden="true" /></ToolButton>
                </>
              ) : (
                <>
                  <ToolButton label={t('bold')} active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={15} aria-hidden="true" /></ToolButton>
                  <ToolButton label={t('italic')} active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={15} aria-hidden="true" /></ToolButton>
                  <ToolButton label={t('underline')} active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}><Underline size={15} aria-hidden="true" /></ToolButton>
                  <ToolButton label={t('strike')} active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough size={15} aria-hidden="true" /></ToolButton>
                  <ToolButton label={t('inlineCode')} active={editor.isActive('code')} onClick={() => editor.chain().focus().toggleCode().run()}><Code2 size={15} aria-hidden="true" /></ToolButton>
                  <ToolButton label={t('link')} active={editor.isActive('link')} onClick={toggleLink}><Link2 size={15} aria-hidden="true" /></ToolButton>
                  {linkOpen && <div className={styles.linkPopover} onMouseDown={(event) => event.stopPropagation()}>
                    <input autoFocus type="url" value={linkValue} placeholder={t('linkPlaceholder')} onChange={(event) => setLinkValue(event.target.value)}
                      onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); applyLink(); } }} />
                    <button type="button" title={t('applyLink')} onClick={applyLink}><Check size={14} aria-hidden="true" /></button>
                    <button type="button" title={t('cancel')} onClick={() => setLinkOpen(false)}><X size={14} aria-hidden="true" /></button>
                  </div>}
                </>
              )}
            </div>
          )}
          {slash && filteredSlashItems.length > 0 && (
            <div className={styles.slashMenu} style={{ top: slash.top, left: slash.left }} role="listbox">
              <p className={styles.slashMenuTitle}>{t('slashCommands')}</p>
              {filteredSlashItems.map((item, index) => {
                const Icon = item.icon;
                return <button key={item.id} type="button" role="option" aria-selected={index === slashIndex}
                  onMouseDown={(event) => event.preventDefault()} onClick={() => chooseSlash(item)}>
                  <span className={styles.slashIcon}><Icon size={16} aria-hidden="true" /></span>
                  <span><strong>{item.label}</strong><small>{item.description}</small></span>
                </button>;
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
