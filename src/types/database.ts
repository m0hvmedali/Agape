export type MoodCategory = 'romantic' | 'calm' | 'adventure' | 'productive'
export type LocationCategory = 'cafes' | 'university' | 'outings' | 'favorites' | 'other'
export type MediaType = 'photo' | 'video' | 'audio'
export type MediaPlacement =
  | 'post'
  | 'reel'
  | 'archive_ticket'
  | 'archive_receipt'
  | 'archive_screenshot'
  | 'archive_candid'
export type ReactionTargetType = 'day' | 'media' | 'message' | 'detail' | 'gratitude'
export type MessageType = 'text' | 'voice' | 'photo' | 'location' | 'memory_share'
export type EventCategory = 'outing' | 'university' | 'anniversary' | 'travel' | 'other'
export type SecretMediaType = 'text' | 'photo' | 'video' | 'audio'
export type LittleDetailCategory =
  | 'first_times'
  | 'inside_jokes'
  | 'quotes'
  | 'small_gifts'
  | 'learned'

export interface Profile {
  id: string
  display_name: string
  handle: string
  bio: string
  avatar_url: string | null
  status_text: string
  status_updated_at: string
  relationship_start_date: string
  created_at: string
  updated_at: string
}

export interface DayMemory {
  id: string
  author_id: string
  memory_date: string
  title: string
  caption: string
  vibe: string
  mood_category: MoodCategory
  location_name: string | null
  location_category: LocationCategory | null
  latitude: number | null
  longitude: number | null
  song_title: string | null
  song_artist: string | null
  song_preview_url: string | null
  song_cover_url: string | null
  quote_text: string | null
  quote_author: string | null
  best_moment: string | null
  funny_moment: string | null
  rating_partner_1: number | null
  rating_partner_2: number | null
  dual_reflections_enabled: boolean
  is_bookmarked: boolean
  is_favorite: boolean
  created_at: string
  updated_at: string
}

export interface Reflection {
  id: string
  day_id: string
  author_id: string
  body: string
  created_at: string
  updated_at: string
}

export interface MediaItem {
  id: string
  day_id: string | null
  author_id: string
  media_type: MediaType
  placement: MediaPlacement
  cloudinary_public_id: string | null
  url: string
  thumbnail_url: string | null
  caption: string | null
  is_photo_of_the_day: boolean
  duration_sec: number | null
  sort_order: number
  metadata: Record<string, unknown>
  created_at: string
}

export interface Comment {
  id: string
  day_id: string
  author_id: string
  body: string
  created_at: string
}

export interface Reaction {
  id: string
  target_type: ReactionTargetType
  target_id: string
  user_id: string
  emoji: string
  created_at: string
}

export interface Message {
  id: string
  sender_id: string
  message_type: MessageType
  body: string | null
  media_url: string | null
  voice_duration_sec: number | null
  shared_day_id: string | null
  location_payload: Record<string, unknown> | null
  read_at: string | null
  created_at: string
}

export interface SharedEvent {
  id: string
  author_id: string
  title: string
  category: EventCategory
  starts_at: string
  location_name: string | null
  reminder_enabled: boolean
  created_at: string
}

export interface NotionFolder {
  id: string
  name: string
  icon: string
  accent_color: string
  sort_order: number
  created_at: string
}

export interface NotionPage {
  id: string
  folder_id: string | null
  author_id: string
  last_edited_by: string | null
  title: string
  icon: string
  cover_url: string | null
  is_pinned: boolean
  status_label: string | null
  tags: string[]
  blocks: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface Letter {
  id: string
  author_id: string
  title: string
  body: string
  seal_style: string
  unlock_at: string | null
  read_at: string | null
  created_at: string
}

export interface LockedLetterMetadata {
  id: string
  author_id: string
  title: string
  seal_style: string
  unlock_at: string
  created_at: string
}

export interface SecretCapsule {
  id: string
  author_id: string
  title: string
  teaser_hint: string | null
  body: string | null
  media_url: string | null
  media_type: SecretMediaType
  unlock_at: string
  created_at: string
}

export interface LockedSecretMetadata {
  id: string
  author_id: string
  title: string
  teaser_hint: string | null
  unlock_at: string
  created_at: string
}

export interface Wish {
  id: string
  author_id: string
  title: string
  notes: string | null
  location_name: string | null
  category: string
  is_fulfilled: boolean
  fulfilled_at: string | null
  converted_day_id: string | null
  created_at: string
}

export interface LittleDetail {
  id: string
  author_id: string
  category: LittleDetailCategory
  content: string
  thumbnail_url: string | null
  detail_date: string
  is_pinned_to_book: boolean
  created_at: string
}

export interface GratitudeEntry {
  id: string
  author_id: string
  body: string
  entry_date: string
  created_at: string
}

export interface SoundtrackSong {
  id: string
  author_id: string
  day_id: string | null
  title: string
  artist: string
  cover_url: string | null
  preview_url: string | null
  external_url: string | null
  mood_tag: string | null
  note: string | null
  created_at: string
}

export interface HiddenSurprise {
  id: string
  slot_number: number
  author_id: string | null
  day_id: string | null
  trigger_location: string
  secret_message: string
  is_unlocked: boolean
  unlocked_at: string | null
  created_at: string
}

export interface LovePingPrompt {
  id: string
  prompt_text: string
  is_active: boolean
  created_at: string
}

export interface LovePingLog {
  id: string
  sender_id: string
  recipient_id: string
  message_text: string
  delivered_via_telegram: boolean
  created_at: string
}

export interface RuleSubItem {
  label: string
  text: string
}

export interface RelationshipRule {
  id: string
  sort_order: number
  title: string
  subtitle: string | null
  body: string
  accent: 'terracotta' | 'sage' | 'ochre' | 'slate' | string
  sub_items: RuleSubItem[]
  author_id: string | null
  created_at: string
}

export interface ProblemEntry {
  id: string
  author_id: string
  title: string
  body: string
  need_tag: string | null
  status: 'open' | 'resolved'
  resolution_note: string | null
  resolved_by: string | null
  resolved_at: string | null
  created_at: string
  updated_at: string
}

export interface CheckInEntry {
  id: string
  author_id: string
  cycle_number: number
  checkin_date: string
  strengths: string
  weaknesses: string
  self_critique: string
  next_month_plan: string
  rating: number | null
  created_at: string
}
