'use client';

import { useState } from 'react';
import { Mark } from '@tiptap/core';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Table as TableIcon,
  Underline,
  Undo2,
  Unlink,
} from 'lucide-react';
import { useFormContext } from './Form';

// text size: a few presets only (small, large, extra large). Saved as a class on a <span>; the public site styles it.
const SIZES = ['sm', 'lg', 'xl'] as const;
const FontSize = Mark.create({
  name: 'fontSize',
  addAttributes() {
    return {
      size: {
        default: null,
        parseHTML: (el: HTMLElement) => SIZES.find((x) => el.classList.contains(`fs-${x}`)) ?? null,
        renderHTML: (attrs: { size?: string | null }) =>
          attrs.size ? { class: `fs-${attrs.size}` } : {},
      },
    };
  },
  parseHTML() {
    return [
      {
        tag: 'span',
        getAttrs: (el: HTMLElement | string) =>
          typeof el !== 'string' && SIZES.some((x) => el.classList.contains(`fs-${x}`))
            ? null
            : false,
      },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', HTMLAttributes, 0];
  },
});

type Props = {
  name: string;
  label: string;
  hint?: string;
  defaultValue?: string | null;
  required?: boolean;
};

function Btn({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()} // keeps the text selection while clicking
      onClick={onClick}
      className={`grid h-8 min-w-8 place-items-center rounded-lg px-1.5 text-sm transition disabled:opacity-30 ${
        active ? 'bg-brand-navy text-white' : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      {children}
    </button>
  );
}

const Sep = () => <span className="mx-1 h-5 w-px bg-slate-200" aria-hidden="true" />;
const icon = 'h-4 w-4';

function Toolbar({ editor }: { editor: Editor }) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [linkError, setLinkError] = useState('');

  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      underline: e.isActive('underline'),
      strike: e.isActive('strike'),
      bullet: e.isActive('bulletList'),
      ordered: e.isActive('orderedList'),
      quote: e.isActive('blockquote'),
      left: e.isActive({ textAlign: 'left' }),
      center: e.isActive({ textAlign: 'center' }),
      right: e.isActive({ textAlign: 'right' }),
      link: e.isActive('link'),
      inTable: e.isActive('table'),
      h1: e.isActive('heading', { level: 1 }),
      h2: e.isActive('heading', { level: 2 }),
      h3: e.isActive('heading', { level: 3 }),
      h4: e.isActive('heading', { level: 4 }),
      sizeSm: e.isActive('fontSize', { size: 'sm' }),
      sizeLg: e.isActive('fontSize', { size: 'lg' }),
      sizeXl: e.isActive('fontSize', { size: 'xl' }),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });

  const chain = () => editor.chain().focus();

  const openLink = () => {
    setUrl((editor.getAttributes('link').href as string) ?? '');
    setLinkError('');
    setLinkOpen(true);
  };

  const applyLink = () => {
    const value = url.trim();
    if (value === '') {
      chain().extendMarkRange('link').unsetLink().run();
    } else if (/^(https:\/\/\S+|mailto:\S+|tel:\S+|\/\S*)$/.test(value)) {
      chain().extendMarkRange('link').setLink({ href: value }).run();
    } else {
      setLinkError('Use a link starting with https://, mailto:, tel: or /');
      return;
    }
    setLinkOpen(false);
  };

  return (
    <div className="rounded-t-xl border-b border-slate-200 bg-slate-50 px-2 py-1.5">
      <div className="flex flex-wrap items-center gap-0.5">
        <Btn label="Undo" disabled={!s.canUndo} onClick={() => chain().undo().run()}>
          <Undo2 className={icon} />
        </Btn>
        <Btn label="Redo" disabled={!s.canRedo} onClick={() => chain().redo().run()}>
          <Redo2 className={icon} />
        </Btn>
        <Sep />
        {/* buttons instead of a dropdown: a dropdown steals the text selection, so the heading was not applied */}
        <Btn
          label="Heading 1 (use once per page, it is the main title. Click again for normal text)"
          active={s.h1}
          onClick={() => chain().toggleHeading({ level: 1 }).run()}
        >
          <span className="text-xs font-bold">H1</span>
        </Btn>
        <Btn
          label="Heading 2 (click again for normal text)"
          active={s.h2}
          onClick={() => chain().toggleHeading({ level: 2 }).run()}
        >
          <span className="text-xs font-bold">H2</span>
        </Btn>
        <Btn
          label="Heading 3 (click again for normal text)"
          active={s.h3}
          onClick={() => chain().toggleHeading({ level: 3 }).run()}
        >
          <span className="text-xs font-bold">H3</span>
        </Btn>
        <Btn
          label="Heading 4 (click again for normal text)"
          active={s.h4}
          onClick={() => chain().toggleHeading({ level: 4 }).run()}
        >
          <span className="text-xs font-bold">H4</span>
        </Btn>
        <Sep />
        {/* text size: click again to go back to normal */}
        {(
          [
            ['sm', 'Small text', s.sizeSm, 'A-'],
            ['lg', 'Large text', s.sizeLg, 'A+'],
            ['xl', 'Extra large text', s.sizeXl, 'A++'],
          ] as const
        ).map(([size, label, active, text]) => (
          <Btn
            key={size}
            label={`${label} (click again for normal size)`}
            active={active}
            onClick={() =>
              active
                ? chain().unsetMark('fontSize').run()
                : chain().setMark('fontSize', { size }).run()
            }
          >
            <span className="text-xs font-bold">{text}</span>
          </Btn>
        ))}
        <Sep />
        <Btn label="Bold" active={s.bold} onClick={() => chain().toggleBold().run()}>
          <Bold className={icon} />
        </Btn>
        <Btn label="Italic" active={s.italic} onClick={() => chain().toggleItalic().run()}>
          <Italic className={icon} />
        </Btn>
        <Btn label="Underline" active={s.underline} onClick={() => chain().toggleUnderline().run()}>
          <Underline className={icon} />
        </Btn>
        <Btn label="Strikethrough" active={s.strike} onClick={() => chain().toggleStrike().run()}>
          <Strikethrough className={icon} />
        </Btn>
        <Sep />
        <Btn
          label="Bulleted list"
          active={s.bullet}
          onClick={() => chain().toggleBulletList().run()}
        >
          <List className={icon} />
        </Btn>
        <Btn
          label="Numbered list"
          active={s.ordered}
          onClick={() => chain().toggleOrderedList().run()}
        >
          <ListOrdered className={icon} />
        </Btn>
        <Btn label="Quote" active={s.quote} onClick={() => chain().toggleBlockquote().run()}>
          <Quote className={icon} />
        </Btn>
        <Sep />
        <Btn label="Align left" active={s.left} onClick={() => chain().setTextAlign('left').run()}>
          <AlignLeft className={icon} />
        </Btn>
        <Btn
          label="Align center"
          active={s.center}
          onClick={() => chain().setTextAlign('center').run()}
        >
          <AlignCenter className={icon} />
        </Btn>
        <Btn
          label="Align right"
          active={s.right}
          onClick={() => chain().setTextAlign('right').run()}
        >
          <AlignRight className={icon} />
        </Btn>
        <Sep />
        <Btn label="Add or edit link" active={s.link} onClick={openLink}>
          <Link2 className={icon} />
        </Btn>
        <Btn
          label="Remove link"
          disabled={!s.link}
          onClick={() => chain().extendMarkRange('link').unsetLink().run()}
        >
          <Unlink className={icon} />
        </Btn>
        <Btn
          label="Insert table"
          onClick={() => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
        >
          <TableIcon className={icon} />
        </Btn>
        <Btn label="Horizontal line" onClick={() => chain().setHorizontalRule().run()}>
          <Minus className={icon} />
        </Btn>
        <Btn label="Clear formatting" onClick={() => chain().unsetAllMarks().clearNodes().run()}>
          <RemoveFormatting className={icon} />
        </Btn>
      </div>

      {s.inTable && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1 border-t border-slate-200 pt-1.5 text-xs">
          <span className="px-1 font-semibold text-slate-500">Table:</span>
          {[
            ['Add row below', () => chain().addRowAfter().run()],
            ['Add column right', () => chain().addColumnAfter().run()],
            ['Delete row', () => chain().deleteRow().run()],
            ['Delete column', () => chain().deleteColumn().run()],
            ['Delete table', () => chain().deleteTable().run()],
          ].map(([text, run]) => (
            <button
              key={text as string}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={run as () => void}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-medium text-slate-600 hover:bg-slate-100"
            >
              {text as string}
            </button>
          ))}
        </div>
      )}

      {linkOpen && (
        <div className="mt-1.5 border-t border-slate-200 pt-1.5">
          <div className="flex items-center gap-2">
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  applyLink();
                }
                if (e.key === 'Escape') setLinkOpen(false);
              }}
              placeholder="https://…"
              aria-label="Link address"
              autoFocus
              className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-brand-red/50"
            />
            <button
              type="button"
              onClick={applyLink}
              className="h-9 rounded-lg bg-brand-navy px-3 text-sm font-semibold text-white"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={() => setLinkOpen(false)}
              className="h-9 rounded-lg px-3 text-sm text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
          </div>
          {linkError && (
            <p role="alert" className="mt-1 text-xs text-brand-red">
              {linkError}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function RichTextField({ name, label, hint, defaultValue, required }: Props) {
  const { errors, markDirty } = useFormContext();
  // the editor's HTML. The hidden box below is what the form sends. It is controlled by React,
  // so a re-render can never put the old text back (setting its value by hand could be overwritten).
  const [html, setHtml] = useState(defaultValue ?? '');
  const error = errors[name];

  const editor = useEditor({
    immediatelyRender: false, // avoids a server/browser mismatch
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4] }, // H1 is allowed, but a page should have only one (its main title)
        code: false,
        codeBlock: false,
        link: { openOnClick: false, autolink: false },
      }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      FontSize,
      Table,
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: defaultValue ?? '',
    editorProps: {
      attributes: { class: 'rte min-h-48 px-4 py-3 outline-none', 'aria-label': label },
    },
    onUpdate: ({ editor: e }) => {
      setHtml(e.isEmpty ? '' : e.getHTML());
      markDirty();
    },
  });

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-slate-700">
        {label}
        {required && <span className="text-brand-red"> *</span>}
      </p>

      <div
        className={`rounded-xl border bg-white transition focus-within:ring-4 ${
          error
            ? 'border-brand-red focus-within:ring-brand-red/10'
            : 'border-slate-200 focus-within:border-brand-red/50 focus-within:ring-brand-red/10'
        }`}
      >
        {editor ? (
          <Toolbar editor={editor} />
        ) : (
          <div className="h-11 rounded-t-xl border-b border-slate-200 bg-slate-50" />
        )}
        <EditorContent editor={editor} />
      </div>

      <input type="hidden" name={name} value={html} readOnly />

      {error ? (
        <p role="alert" className="mt-1.5 text-sm text-brand-red">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}
