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
  activeAudioUrl: string | null
  openComposer: (tab?: ComposerTab, prefill?: ComposerPrefill | null) => void
  closeComposer: () => void
  setComposerTab: (tab: ComposerTab) => void
  setActiveAudioUrl: (url: string | null) => void
}

export const useUiStore = create<UiState>((set) => ({
  composerOpen: false,
  composerTab: 'Post',
  composerPrefill: null,
  activeAudioUrl: null,
  openComposer: (tab = 'Post', prefill = null) =>
    set({ composerOpen: true, composerTab: tab, composerPrefill: prefill }),
  closeComposer: () => set({ composerOpen: false, composerPrefill: null }),
  setComposerTab: (composerTab) => set({ composerTab }),
  setActiveAudioUrl: (activeAudioUrl) => set({ activeAudioUrl }),
}))
