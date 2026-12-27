import { supabase } from '@/lib/supabase'
import type { DayMemory, Letter, MediaItem, Reflection, Wish } from '@/types/database'

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export async function fetchFullBookExport() {
  const [
    profiles,
    days,
    media,
    reflections,
    letters,
    wishes,
    events,
    details,
    gratitude,
    soundtrack,
    notionPages,
  ] = await Promise.all([
    supabase.from('profiles').select('*'),
    supabase.from('days').select('*').order('memory_date', { ascending: false }),
    supabase.from('media').select('*').order('created_at', { ascending: false }),
    supabase.from('reflections').select('*'),
    supabase.from('letters').select('*').order('created_at', { ascending: false }),
    supabase.from('wishes').select('*').order('created_at', { ascending: false }),
    supabase.from('events').select('*').order('starts_at', { ascending: true }),
    supabase.from('little_details').select('*').order('detail_date', { ascending: false }),
    supabase.from('gratitude_entries').select('*').order('entry_date', { ascending: false }),
    supabase.from('soundtrack_songs').select('*').order('created_at', { ascending: false }),
    supabase.from('notion_pages').select('*').order('updated_at', { ascending: false }),
  ])

  return {
    exportedAt: new Date().toISOString(),
    app: 'Agape — Our Book',
    profiles: profiles.data ?? [],
    days: (days.data ?? []) as DayMemory[],
    media: (media.data ?? []) as MediaItem[],
    reflections: (reflections.data ?? []) as Reflection[],
    letters: (letters.data ?? []) as Letter[],
    wishes: (wishes.data ?? []) as Wish[],
    events: events.data ?? [],
    little_details: details.data ?? [],
    gratitude_entries: gratitude.data ?? [],
    soundtrack_songs: soundtrack.data ?? [],
    notion_pages: notionPages.data ?? [],
  }
}

export async function downloadBookJson() {
  const payload = await fetchFullBookExport()
  const stamp = new Date().toISOString().slice(0, 10)
  triggerDownload(
    `agape-our-book-${stamp}.json`,
    JSON.stringify(payload, null, 2),
    'application/json',
  )
}

export async function downloadBookMarkdown() {
  const payload = await fetchFullBookExport()
  const stamp = new Date().toISOString().slice(0, 10)

  const lines: string[] = [
    '# Agape — Our Book',
    `Exported on ${stamp}`,
    '',
    '## Memories & Days',
    '',
  ]

  for (const day of payload.days) {
    lines.push(`### ${day.memory_date} — ${day.title} (${day.vibe})`)
    if (day.location_name) lines.push(`- **Location**: ${day.location_name}`)
    if (day.song_title) lines.push(`- **Song**: ${day.song_title}${day.song_artist ? ` · ${day.song_artist}` : ''}`)
    if (day.caption) lines.push(`\n${day.caption}\n`)
    if (day.quote_text) lines.push(`> “${day.quote_text}”\n`)
    if (day.best_moment) lines.push(`- **Best Moment**: ${day.best_moment}`)
    if (day.funny_moment) lines.push(`- **Funny Moment**: ${day.funny_moment}`)

    const dayReflections = payload.reflections.filter((r) => r.day_id === day.id)
    for (const r of dayReflections) {
      lines.push(`- **Reflection**: ${r.body}`)
    }

    const dayMedia = payload.media.filter((m) => m.day_id === day.id)
    for (const m of dayMedia) {
      lines.push(`- **Media**: ${m.url}`)
    }
    lines.push('')
  }

  lines.push('## Letters', '')
  for (const letter of payload.letters) {
    lines.push(`### ${letter.title} (${letter.created_at.slice(0, 10)})`)
    lines.push(letter.body, '')
  }

  lines.push('## Wishes', '')
  for (const wish of payload.wishes) {
    lines.push(`- [${wish.is_fulfilled ? 'x' : ' '}] ${wish.title}${wish.location_name ? ` (${wish.location_name})` : ''}`)
  }

  triggerDownload(`agape-our-book-${stamp}.md`, lines.join('\n'), 'text/markdown;charset=utf-8')
}
