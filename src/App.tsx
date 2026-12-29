import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { QueryClientProvider } from '@tanstack/react-query'
import { LittleArchivePage } from '@/features/archive/LittleArchivePage'
import { AuthGuard } from '@/features/auth/AuthGuard'
import { LoginPage } from '@/features/auth/LoginPage'
import { OurBookPage } from '@/features/book/OurBookPage'
import { CalendarTimelinePage } from '@/features/calendar/CalendarTimelinePage'
import { CheckInsPage } from '@/features/checkins/CheckInsPage'
import { PrivateChatPage } from '@/features/chat/PrivateChatPage'
import { CreateActionSheet } from '@/features/composer/CreateActionSheet'
import { OurDaysPage } from '@/features/days/OurDaysPage'
import { LittleDetailsPage } from '@/features/details/LittleDetailsPage'
import { EventsPage } from '@/features/events/EventsPage'
import { HomeFeedPage } from '@/features/feed/HomeFeedPage'
import { GratitudePage } from '@/features/gratitude/GratitudePage'
import { LettersPage } from '@/features/letters/LettersPage'
import { LovePingListener } from '@/features/love-ping/LovePingListener'
import { LovePingSheet } from '@/features/love-ping/LovePingSheet'
import { MemoryMapPage } from '@/features/map/MemoryMapPage'
import { NotionEditorPage } from '@/features/notion/NotionEditorPage'
import { NotionHubPage } from '@/features/notion/NotionHubPage'
import { ProblemsPage } from '@/features/problems/ProblemsPage'
import { ReelsPlayerPage } from '@/features/reels/ReelsPlayerPage'
import { OurRulesPage } from '@/features/rules/OurRulesPage'
import { SecretsPage } from '@/features/secrets/SecretsPage'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { SoundtrackPage } from '@/features/soundtrack/SoundtrackPage'
import { OurSpacePage } from '@/features/space/OurSpacePage'
import { StatisticsPage } from '@/features/stats/StatisticsPage'
import { WishesPage } from '@/features/wishes/WishesPage'
import { queryClient } from '@/lib/queryClient'

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <AuthGuard>
                <OurBookPage />
              </AuthGuard>
            }
          />
          <Route
            path="/days/:id"
            element={
              <AuthGuard>
                <OurDaysPage />
              </AuthGuard>
            }
          />
          <Route
            path="/map"
            element={
              <AuthGuard>
                <MemoryMapPage />
              </AuthGuard>
            }
          />
          <Route
            path="/space"
            element={
              <AuthGuard>
                <OurSpacePage />
              </AuthGuard>
            }
          />
          <Route
            path="/letters"
            element={
              <AuthGuard>
                <LettersPage />
              </AuthGuard>
            }
          />
          <Route
            path="/wishes"
            element={
              <AuthGuard>
                <WishesPage />
              </AuthGuard>
            }
          />
          <Route
            path="/settings"
            element={
              <AuthGuard>
                <SettingsPage />
              </AuthGuard>
            }
          />
          <Route
            path="/feed"
            element={
              <AuthGuard>
                <HomeFeedPage />
              </AuthGuard>
            }
          />
          <Route
            path="/reels"
            element={
              <AuthGuard>
                <ReelsPlayerPage />
              </AuthGuard>
            }
          />
          <Route
            path="/chat"
            element={
              <AuthGuard>
                <PrivateChatPage />
              </AuthGuard>
            }
          />
          <Route
            path="/notion"
            element={
              <AuthGuard>
                <NotionHubPage />
              </AuthGuard>
            }
          />
          <Route
            path="/notion/:id"
            element={
              <AuthGuard>
                <NotionEditorPage />
              </AuthGuard>
            }
          />
          <Route
            path="/secrets"
            element={
              <AuthGuard>
                <SecretsPage />
              </AuthGuard>
            }
          />
          <Route
            path="/gratitude"
            element={
              <AuthGuard>
                <GratitudePage />
              </AuthGuard>
            }
          />
          <Route
            path="/archive"
            element={
              <AuthGuard>
                <LittleArchivePage />
              </AuthGuard>
            }
          />
          <Route
            path="/details"
            element={
              <AuthGuard>
                <LittleDetailsPage />
              </AuthGuard>
            }
          />
          <Route
            path="/soundtrack"
            element={
              <AuthGuard>
                <SoundtrackPage />
              </AuthGuard>
            }
          />
          <Route
            path="/events"
            element={
              <AuthGuard>
                <EventsPage />
              </AuthGuard>
            }
          />
          <Route
            path="/calendar"
            element={
              <AuthGuard>
                <CalendarTimelinePage />
              </AuthGuard>
            }
          />
          <Route
            path="/stats"
            element={
              <AuthGuard>
                <StatisticsPage />
              </AuthGuard>
            }
          />
          <Route
            path="/rules"
            element={
              <AuthGuard>
                <OurRulesPage />
              </AuthGuard>
            }
          />
          <Route
            path="/problems"
            element={
              <AuthGuard>
                <ProblemsPage />
              </AuthGuard>
            }
          />
          <Route
            path="/check-ins"
            element={
              <AuthGuard>
                <CheckInsPage />
              </AuthGuard>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <CreateActionSheet />
        <LovePingSheet />
        <LovePingListener />
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
