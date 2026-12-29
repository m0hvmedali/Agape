import { supabase } from '@/lib/supabase'

export type PartnerNotifyEventType =
  | 'message'
  | 'post'
  | 'reel'
  | 'event'
  | 'note'
  | 'letter'
  | 'secret'
  | 'wish'
  | 'reflection'
  | 'comment'
  | 'reaction'
  | 'song'
  | 'archive'
  | 'detail'
  | 'gratitude'
  | 'surprise'
  | 'problem'
  | 'problem_resolved'
  | 'checkin'

export interface NotifyPartnerPayload {
  eventType: PartnerNotifyEventType
  title?: string
  preview?: string
}

export function notifyPartner(payload: NotifyPartnerPayload): void {
  void supabase.functions
    .invoke('notify-partner', { body: payload })
    .catch(() => {
      // Fire-and-forget: never disrupt primary UX
    })
}
