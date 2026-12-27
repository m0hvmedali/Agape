import { create } from 'zustand'

export type ComposerTab = 'Post' | 'Reel' | 'Secret' | 'Event' | 'Note'

export interface ComposerPrefill {
  title?: string
  locationName?: string
  wishId?: string
}

interface UiState {
  composerOpen: boolean
  composerTab: ComposerTab
  composerPrefill: ComposerPrefill | null
  lovePingOpen: boolean
  activeAudioUrl: string | null
  openComposer: (tab?: ComposerTab, prefill?: ComposerPrefill | null) => void
  closeComposer: () => void
  setComposerTab: (tab: ComposerTab) => void
  openLovePing: () => void
  closeLovePing: () => void
  setActiveAudioUrl: (url: string | null) => void
}

export const useUiStore = create<UiState>((set) => ({
  composerOpen: false,
  composerTab: 'Post',
  composerPrefill: null,
  lovePingOpen: false,
  activeAudioUrl: null,
  openComposer: (tab = 'Post', prefill = null) =>
    set({ composerOpen: true, composerTab: tab, composerPrefill: prefill }),
  closeComposer: () => set({ composerOpen: false, composerPrefill: null }),
  setComposerTab: (composerTab) => set({ composerTab }),
  openLovePing: () => set({ lovePingOpen: true }),
  closeLovePing: () => set({ lovePingOpen: false }),
  setActiveAudioUrl: (activeAudioUrl) => set({ activeAudioUrl }),
}))
