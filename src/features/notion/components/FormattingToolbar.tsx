import { useRef } from 'react'
import type { Editor } from '@tiptap/react'
import { CheckSquare, Code2, Heading, Image as ImageIcon, List, Plus, Sparkles } from 'lucide-react'
import { uploadMediaToCloudinary } from '@/lib/cloudinary'

interface FormattingToolbarProps {
  editor: Editor | null
}

export function FormattingToolbar({ editor }: FormattingToolbarProps) {
  const imageInputRef = useRef<HTMLInputElement | null>(null)

  if (!editor) return null

  const handleImageUpload = async (file: File | undefined) => {
    if (!file) return
    const uploaded = await uploadMediaToCloudinary(file)
    editor.chain().focus().setImage({ src: uploaded.url }).run()
  }

  return (
    <div className="fixed bottom-4 inset-x-0 z-30 max-w-[448px] mx-auto px-lg">
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handleImageUpload(e.target.files?.[0])}
      />

      <nav
        aria-label="Block formatting toolbar"
        className="bg-surface/95 border border-border rounded-full px-sm py-xs shadow-md flex items-center justify-between gap-xs"
      >
        <button
          type="button"
          onClick={() =>
            editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
          }
          aria-label="Insert table block"
          className="w-8 h-8 rounded-full bg-terracotta-deep text-on-terracotta-deep flex items-center justify-center shrink-0 transition-transform duration-150 active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={2.25} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          aria-label="Heading block"
          className="w-8 h-8 rounded-full text-on-surface-muted hover:text-on-surface hover:bg-surface-subtle flex items-center justify-center cursor-pointer"
        >
          <Heading className="w-4 h-4" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleTaskList().run()}
          aria-label="Checklist block"
          className="w-8 h-8 rounded-full text-on-surface-muted hover:text-on-surface hover:bg-surface-subtle flex items-center justify-center cursor-pointer"
        >
          <CheckSquare className="w-4 h-4" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          aria-label="Bullet list block"
          className="w-8 h-8 rounded-full text-on-surface-muted hover:text-on-surface hover:bg-surface-subtle flex items-center justify-center cursor-pointer"
        >
          <List className="w-4 h-4" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          aria-label="Callout block"
          className="w-8 h-8 rounded-full text-on-surface-muted hover:text-on-surface hover:bg-surface-subtle flex items-center justify-center cursor-pointer"
        >
          <Sparkles className="w-4 h-4" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          onClick={() => imageInputRef.current?.click()}
          aria-label="Image block"
          className="w-8 h-8 rounded-full text-on-surface-muted hover:text-on-surface hover:bg-surface-subtle flex items-center justify-center cursor-pointer"
        >
          <ImageIcon className="w-4 h-4" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          aria-label="Code block"
          className="w-8 h-8 rounded-full text-on-surface-muted hover:text-on-surface hover:bg-surface-subtle flex items-center justify-center cursor-pointer"
        >
          <Code2 className="w-4 h-4" strokeWidth={1.75} />
        </button>
      </nav>
    </div>
  )
}
