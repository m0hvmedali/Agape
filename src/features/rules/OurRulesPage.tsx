import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarCheck,
  Eye,
  HeartHandshake,
  MessageCircle,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Wind,
  X,
} from 'lucide-react'
import { Link } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/features/auth/useAuth'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import type { RelationshipRule } from '@/types/database'

const DEFAULT_RULES: RelationshipRule[] = [
  {
    id: 'default-1',
    sort_order: 1,
    title: 'Direct',
    subtitle: 'وضوح بدون تلميحات',
    body: 'إننا دايماً هنبقى واضحين مع بعض من غير تلميحات. لو زعلتي هتقولي زعلتي من إيه، مفيش "المفروض تفهم أنت".',
    accent: 'terracotta',
    sub_items: [],
    author_id: null,
    created_at: '',
  },
  {
    id: 'default-2',
    sort_order: 2,
    title: 'Problem, Not Person',
    subtitle: 'أنا وانتِ ضد المشكلة',
    body: 'أنا وانتِ ضد المشكلة وأنا وانتِ بنحل المشكلة. مش أنا ضدك ولا أنتِ ضدي — إحنا الاتنين ضد المشكلة.',
    accent: 'sage',
    sub_items: [],
    author_id: null,
    created_at: '',
  },
  {
    id: 'default-3',
    sort_order: 3,
    title: 'Space',
    subtitle: 'مساحة للهدوء',
    body: 'لما حد فينا يحتاج مساحة ياخد نفسه ويهدى، بنحترم ده تماماً ونرجع نتكلم بهدوء.',
    accent: 'slate',
    sub_items: [],
    author_id: null,
    created_at: '',
  },
  {
    id: 'default-4',
    sort_order: 4,
    title: 'Honesty',
    subtitle: 'الصراحة الكاملة',
    body: 'حتى لو الحقيقة بتزعل هتتقال زي ما هي، حتى لو أوفر هتتقال بوضوح واحترام.',
    accent: 'ochre',
    sub_items: [],
    author_id: null,
    created_at: '',
  },
  {
    id: 'default-5',
    sort_order: 5,
    title: 'Support',
    subtitle: 'دايماً في ضهر بعض',
    body: 'في أي موقف أنا فيه أو أنتِ فيه مش هنقلل منه، هنديله كل اهتمامنا وهنبقى دايماً في ضهر بعض.',
    accent: 'sage',
    sub_items: [],
    author_id: null,
    created_at: '',
  },
  {
    id: 'default-6',
    sort_order: 6,
    title: 'Bid',
    subtitle: 'الاهتمام بالتفاصيل الصغيرة',
    body: 'أي كومنت، أي كلمة صغيرة، ريل إنستا، أي محاولة للفت الانتباه التاني يهتم بيها كويس وميكبرش لمجرد إنها حاجة صغيرة. تراكم الحاجات الصغيرة هو اللي بيبني العلاقة.',
    accent: 'terracotta',
    sub_items: [],
    author_id: null,
    created_at: '',
  },
  {
    id: 'default-7',
    sort_order: 7,
    title: 'CCDS',
    subtitle: 'أربع حاجات ممنوعة تماماً',
    body: 'أربع طرق تواصل بنمنعها تماماً وقت الخلاف عشان نحافظ على احترامنا لبعض:',
    accent: 'ochre',
    sub_items: [
      {
        label: 'Criticism',
        text: 'بدل «أنتِ أنانية»، نقول: «أنا حسيت إنك مضايقة من الموقف».',
      },
      {
        label: 'Contempt',
        text: 'التريقة والكلام من فوق ممنوع تماماً.',
      },
      {
        label: 'Defensiveness',
        text: 'أي آلية دفاع أو إنكار أو إسقاط ممنوعة.',
      },
      {
        label: 'Stonewalling',
        text: 'الصمت العقابي ممنوع تماماً.',
      },
    ],
    author_id: null,
    created_at: '',
  },
  {
    id: 'default-8',
    sort_order: 8,
    title: 'Not Test Anything',
    subtitle: 'مفيش اختبارات',
    body: 'الاختبارات — «هل هو بيحبني؟»، «هختبر غيرته»، «هل بيغير عليا هروح أكلمه على ولد أشوف» — ممنوع تماماً.',
    accent: 'terracotta',
    sub_items: [],
    author_id: null,
    created_at: '',
  },
  {
    id: 'default-9',
    sort_order: 9,
    title: 'Repair Attempts',
    subtitle: 'تهدئة الموقف',
    body: 'لما نحس إن المشكلة بدأت تكبر، حد فينا يتنازل ويهدّي الوضع لحد ما نهدى ونعرف نتفاهم.',
    accent: 'sage',
    sub_items: [],
    author_id: null,
    created_at: '',
  },
  {
    id: 'default-10',
    sort_order: 10,
    title: 'Check-ins',
    subtitle: 'مراجعة كل 30 يوم',
    body: 'كل 30 يوم هنراجع نفسنا ونراجع علاقتنا: نشوف العيوب، المميزات، وننقد نفسنا ونصلح عشان نكون أحسن الشهر اللي بعده.',
    accent: 'slate',
    sub_items: [],
    author_id: null,
    created_at: '',
  },
]

const ACCENT_STYLES: Record<
  string,
  { badge: string; border: string; iconBg: string }
> = {
  terracotta: {
    badge: 'bg-terracotta-tint text-terracotta-deep border-terracotta/25',
    border: 'border-terracotta/25',
    iconBg: 'bg-terracotta-tint text-terracotta-deep',
  },
  sage: {
    badge: 'bg-mood-sage-tint text-mood-sage border-mood-sage/25',
    border: 'border-mood-sage/25',
    iconBg: 'bg-mood-sage-tint text-mood-sage',
  },
  ochre: {
    badge: 'bg-mood-ochre-tint text-mood-ochre border-mood-ochre/25',
    border: 'border-mood-ochre/25',
    iconBg: 'bg-mood-ochre-tint text-mood-ochre',
  },
  slate: {
    badge: 'bg-mood-slate-tint text-mood-slate border-mood-slate/25',
    border: 'border-mood-slate/25',
    iconBg: 'bg-mood-slate-tint text-mood-slate',
  },
}

function getRuleIcon(order: number) {
  switch (order) {
    case 1:
      return MessageCircle
    case 2:
      return ShieldCheck
    case 3:
      return Wind
    case 4:
      return Eye
    case 5:
      return HeartHandshake
    case 6:
      return Sparkles
    case 7:
      return ShieldAlert
    case 8:
      return ShieldAlert
    case 9:
      return Sun
    default:
      return CalendarCheck
  }
}

export function OurRulesPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const [addOpen, setAddOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [subtitle, setSubtitle] = useState('')
  const [body, setBody] = useState('')
  const [accent, setAccent] = useState<'terracotta' | 'sage' | 'ochre' | 'slate'>('terracotta')

  const { data: dbRules } = useQuery({
    queryKey: ['relationship-rules'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('relationship_rules')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true })
      if (error) return [] as RelationshipRule[]
      return (data ?? []) as RelationshipRule[]
    },
  })

  const rules = dbRules && dbRules.length > 0 ? dbRules : DEFAULT_RULES

  const createRule = useMutation({
    mutationFn: async () => {
      if (!user) return
      const nextOrder = rules.length + 1
      const { error } = await supabase.from('relationship_rules').insert({
        sort_order: nextOrder,
        title: title.trim(),
        subtitle: subtitle.trim() || null,
        body: body.trim(),
        accent,
        author_id: user.id,
      })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['relationship-rules'] })
      setTitle('')
      setSubtitle('')
      setBody('')
      setAddOpen(false)
    },
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !body.trim()) return
    createRule.mutate()
  }

  return (
    <AppShell showBottomNav={false}>
      <header className="sticky top-0 z-30 bg-background/95 border-b border-border px-lg py-md flex items-center justify-between gap-sm">
        <div className="flex items-center gap-sm min-w-0">
          <Link
            to="/space"
            aria-label="Back to Our Space"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-surface-subtle shrink-0"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
          </Link>
          <h1 className="font-headline text-headline-md text-on-surface truncate">
            Our Rules
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-xs px-md py-sm rounded-full bg-terracotta-deep text-on-terracotta-deep font-label text-label-md whitespace-nowrap shrink-0 hover:bg-terracotta cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          <span>Add Rule</span>
        </button>
      </header>

      <main className="flex-1 px-lg py-lg pb-16 flex flex-col gap-lg">
        {/* Editorial Covenant Hero */}
        <section className="book-paper bg-book-page border border-border rounded-card p-xl flex flex-col gap-sm relative overflow-hidden">
          <span className="font-label text-label-sm text-terracotta-deep uppercase tracking-wider">
            Our Covenant · عهدنا
          </span>
          <h2 className="font-editorial text-editorial-lg text-on-surface">
            How We Love &amp; Protect Us
          </h2>
          <p dir="rtl" className="font-body text-body-md text-on-surface-muted leading-relaxed">
            القواعد اللي اتفقنا نمشي عليها عشان نفضل فاهمين بعض، نحمي علاقتنا، ونكبر سوا كل شهر.
          </p>

          <div className="grid grid-cols-2 gap-sm pt-xs">
            <Link
              to="/problems"
              className="rounded-md bg-surface border border-border px-md py-sm flex items-center justify-between hover:border-terracotta/40 transition-colors"
            >
              <span className="font-label text-label-md text-on-surface">Problems</span>
              <ArrowUpRight className="w-4 h-4 text-terracotta-deep" strokeWidth={1.75} />
            </Link>
            <Link
              to="/check-ins"
              className="rounded-md bg-surface border border-border px-md py-sm flex items-center justify-between hover:border-terracotta/40 transition-colors"
            >
              <span className="font-label text-label-md text-on-surface">30-Day Check-in</span>
              <ArrowUpRight className="w-4 h-4 text-terracotta-deep" strokeWidth={1.75} />
            </Link>
          </div>
        </section>

        {/* Rule Boxes */}
        <section aria-label="Agreed Rules" className="flex flex-col gap-md">
          {rules.map((rule, idx) => {
            const style = ACCENT_STYLES[rule.accent] ?? ACCENT_STYLES.terracotta
            const Icon = getRuleIcon(rule.sort_order || idx + 1)
            const num = String(rule.sort_order || idx + 1).padStart(2, '0')
            const isProblemRule = rule.title.toLowerCase().includes('problem')
            const isCheckinRule = rule.title.toLowerCase().includes('check-in')

            return (
              <article
                key={rule.id}
                className={cn(
                  'bg-surface border rounded-card p-lg flex flex-col gap-md shadow-xs',
                  style.border,
                )}
              >
                <div className="flex items-start justify-between gap-sm">
                  <div className="flex items-center gap-sm min-w-0">
                    <span
                      className={cn(
                        'w-9 h-9 rounded-md flex items-center justify-center shrink-0',
                        style.iconBg,
                      )}
                    >
                      <Icon className="w-4 h-4" strokeWidth={1.85} />
                    </span>
                    <div className="flex flex-col min-w-0">
                      <h3 className="font-headline text-headline-md text-on-surface truncate">
                        {rule.title}
                      </h3>
                      {rule.subtitle && (
                        <span dir="rtl" className="font-label text-label-sm text-on-surface-muted">
                          {rule.subtitle}
                        </span>
                      )}
                    </div>
                  </div>

                  <span
                    className={cn(
                      'px-sm py-0.5 rounded-full border font-label text-label-sm tabular-nums shrink-0',
                      style.badge,
                    )}
                  >
                    #{num}
                  </span>
                </div>

                <p
                  dir="rtl"
                  className="font-body text-body-md text-on-surface leading-relaxed whitespace-pre-line"
                >
                  {rule.body}
                </p>

                {/* Structured 4-pillar CCDS Grid */}
                {Array.isArray(rule.sub_items) && rule.sub_items.length > 0 && (
                  <div className="grid grid-cols-1 gap-xs pt-xs">
                    {rule.sub_items.map((item) => (
                      <div
                        key={item.label}
                        className="rounded-md bg-background border border-border px-md py-sm flex flex-col gap-0.5"
                      >
                        <span className="font-title text-title-sm text-terracotta-deep">
                          {item.label}
                        </span>
                        <span dir="rtl" className="font-body text-body-sm text-on-surface-muted">
                          {item.text}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {isProblemRule && (
                  <Link
                    to="/problems"
                    className="self-start inline-flex items-center gap-xs font-label text-label-sm text-terracotta-deep hover:underline pt-xs"
                  >
                    <span>افتح صفحة Problems لتفريغ وحل أي موقف</span>
                    <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </Link>
                )}

                {isCheckinRule && (
                  <Link
                    to="/check-ins"
                    className="self-start inline-flex items-center gap-xs font-label text-label-sm text-terracotta-deep hover:underline pt-xs"
                  >
                    <span>افتح صفحة Check-ins (مراجعة كل 30 يوم)</span>
                    <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </Link>
                )}
              </article>
            )
          })}
        </section>
      </main>

      {addOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add New Rule"
          className="fixed inset-0 z-50 bg-on-surface/40 flex items-end justify-center"
        >
          <div className="w-full max-w-[448px] bg-background rounded-t-lg border-t border-x border-border flex flex-col overflow-hidden">
            <header className="px-lg pt-sm pb-md border-b border-border flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">Add Agreed Rule</h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="w-9 h-9 rounded-full bg-surface border border-border flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </header>

            <form onSubmit={handleSubmit} className="p-lg flex flex-col gap-md">
              <Input
                placeholder="Rule title (e.g. Gratitude)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <Input
                placeholder="Short Arabic subtitle (optional)"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                dir="rtl"
              />
              <textarea
                rows={4}
                dir="rtl"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="اكتب القاعدة اللي اتفقنا عليها بوضوح..."
                required
                className="w-full rounded-card bg-surface border border-border px-lg py-md font-body text-body-md text-on-surface resize-none focus:outline-none focus:border-terracotta"
              />
              <div className="flex items-center gap-xs">
                {(['terracotta', 'sage', 'ochre', 'slate'] as const).map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setAccent(color)}
                    className={cn(
                      'px-md py-xs rounded-full border font-label text-label-sm capitalize cursor-pointer',
                      accent === color
                        ? ACCENT_STYLES[color].badge
                        : 'bg-surface border-border text-on-surface-muted',
                    )}
                  >
                    {color}
                  </button>
                ))}
              </div>
              <Button type="submit" disabled={createRule.isPending} className="w-full">
                {createRule.isPending ? 'Saving…' : 'Save Rule'}
              </Button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  )
}
