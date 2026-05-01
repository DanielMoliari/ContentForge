import { useState, type FormEvent } from 'react'

import { useTemplates, useCreateTemplate, useDeleteTemplate } from '@/hooks/useTemplates'
import { useToastStore } from '@/stores/toastStore'
import { Badge } from '@/components/ui/Badge'
import type { TransformationFormat, Tone } from '@/types'

const FORMAT_OPTIONS: TransformationFormat[] = [
  'LINKEDIN',
  'TWITTER',
  'NEWSLETTER',
  'CAROUSEL',
  'SUMMARY',
]

const DEFAULT_TONE: Tone = 'PROFESSIONAL'

interface FormState {
  name: string
  format: TransformationFormat
  tone: Tone
  systemPrompt: string
  toneModifier: string
  isDefault: boolean
}

const EMPTY_FORM: FormState = {
  name: '',
  format: 'LINKEDIN',
  tone: DEFAULT_TONE,
  systemPrompt: '',
  toneModifier: '',
  isDefault: false,
}

function SkeletonCard() {
  return <div className="card h-24 skeleton" />
}

export default function TemplatesPage() {
  const addToast = useToastStore((s) => s.add)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)

  const { data: templates, isLoading } = useTemplates()
  const createMutation = useCreateTemplate()
  const deleteMutation = useDeleteTemplate()

  function handleChange<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!form.name.trim()) {
      addToast('Template name is required', 'error')
      return
    }
    try {
      const trimmedPrompt = form.systemPrompt.trim()
      await createMutation.mutateAsync({
        name: form.name.trim(),
        format: form.format,
        tone: form.tone,
        ...(trimmedPrompt ? { systemPrompt: trimmedPrompt } : {}),
      })
      addToast('Template created', 'success')
      setForm(EMPTY_FORM)
      setShowForm(false)
    } catch {
      addToast('Failed to create template', 'error')
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteMutation.mutateAsync(id)
      addToast('Template deleted', 'success')
    } catch {
      addToast('Failed to delete template', 'error')
    }
  }

  const list = Array.isArray(templates) ? templates : []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-100">Templates</h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            Override default prompts for any format
          </p>
        </div>
        <button
          className="btn-primary"
          onClick={() => setShowForm((v) => !v)}
        >
          {showForm ? 'Cancel' : 'New template +'}
        </button>
      </div>

      {/* Inline form */}
      {showForm && (
        <div className="card p-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="input-label" htmlFor="tpl-name">
                Name
              </label>
              <input
                id="tpl-name"
                className="input"
                placeholder="My LinkedIn template"
                value={form.name}
                onChange={(e) => handleChange('name', e.target.value)}
              />
            </div>

            <div>
              <label className="input-label" htmlFor="tpl-format">
                Format
              </label>
              <select
                id="tpl-format"
                className="input"
                value={form.format}
                onChange={(e) => handleChange('format', e.target.value as TransformationFormat)}
              >
                {FORMAT_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="input-label" htmlFor="tpl-system-prompt">
                System Prompt
              </label>
              <textarea
                id="tpl-system-prompt"
                className="input resize-none"
                rows={6}
                placeholder="You are an expert..."
                value={form.systemPrompt}
                onChange={(e) => handleChange('systemPrompt', e.target.value)}
              />
            </div>

            <div>
              <label className="input-label" htmlFor="tpl-tone-modifier">
                Tone Modifier
              </label>
              <textarea
                id="tpl-tone-modifier"
                className="input resize-none"
                rows={3}
                placeholder="Optional tone override..."
                value={form.toneModifier}
                onChange={(e) => handleChange('toneModifier', e.target.value)}
              />
            </div>

            <div>
              <label className="flex items-center gap-2 cursor-pointer text-sm text-zinc-300">
                <input
                  type="checkbox"
                  className="rounded border-zinc-700 bg-zinc-900 accent-amber-500"
                  checked={form.isDefault}
                  onChange={(e) => handleChange('isDefault', e.target.checked)}
                />
                Set as default for this format
              </label>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                className="btn-primary"
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? 'Saving…' : 'Save template'}
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setForm(EMPTY_FORM)
                  setShowForm(false)
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* List */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : list.length === 0 ? (
        <div className="card p-10 flex flex-col items-center justify-center text-center space-y-2">
          <div className="text-4xl opacity-20">📝</div>
          <p className="text-zinc-300 font-medium">No custom templates yet</p>
          <p className="text-sm text-zinc-500 max-w-sm">
            Templates let you override the default prompts for any format.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {list.map((tpl) => (
            <div key={tpl.id} className="card p-4 space-y-2">
              <div className="flex items-center gap-2">
                <span className="font-medium text-zinc-100 flex-1 truncate">
                  {tpl.name}
                </span>
                <span className="badge-amber">{tpl.format}</span>
              </div>

              {tpl.systemPrompt && (
                <p className="text-zinc-500 text-xs line-clamp-2">
                  {tpl.systemPrompt}
                </p>
              )}

              <div className="flex items-center text-xs text-zinc-600">
                <span>
                  {new Date(tpl.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
                <button
                  className="btn-ghost text-red-400 hover:text-red-300 ml-auto px-2 py-1 text-xs"
                  onClick={() => handleDelete(tpl.id)}
                  disabled={deleteMutation.isPending}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
