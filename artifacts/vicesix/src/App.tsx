import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import AvatarPage from "@/pages/avatar";
import LoginPage from "@/pages/login";
import SignupPage from "@/pages/signup";
import DashboardPage from "@/pages/dashboard";
import ThreadDetailPage from "@/pages/thread-detail";
import CrewsPage from "@/pages/crews";
import CrewDetailPage from "@/pages/crew-detail";
import MissionsPage from "@/pages/missions";
import LeaderboardPage from "@/pages/leaderboard";
import StorePage from "@/pages/store";
import EventsPage from "@/pages/events";
import ProfilePage from "@/pages/profile";
import BookmarksPage from "@/pages/bookmarks";
import SearchPage from "@/pages/search";
import NotificationsPage from "@/pages/notifications";
import TagPage from "@/pages/tag";
import ModPage from "@/pages/mod";
import { AuthProvider, useAuth } from "@/contexts/auth-context";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

function Spinner() {
  return (
    <div className="min-h-screen bg-[#0b0d12] flex items-center justify-center">
      <div className="w-8 h-8 rounded-full border-2 border-[#ff3b8a] border-t-transparent animate-spin" />
    </div>
  );
}

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <Spinner />;
  if (!user) return <Redirect to="/login" />;
  return <>{children}</>;
}

function GuestGuard({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <Spinner />;
  if (user) return <Redirect to="/dashboard" />;
  return <>{children}</>;
}

function Router() {
  return (
    <Switch>
      <Route path="/login">
        <GuestGuard>
          <LoginPage />
        </GuestGuard>
      </Route>
      <Route path="/signup">
        <GuestGuard>
          <SignupPage />
        </GuestGuard>
      </Route>
      <Route path="/">
        <AuthGuard>
          <Redirect to="/dashboard" />
        </AuthGuard>
      </Route>
      <Route path="/avatar">
        <AuthGuard>
          <AvatarPage />
        </AuthGuard>
      </Route>
      <Route path="/dashboard">
        <AuthGuard>
          <DashboardPage />
        </AuthGuard>
      </Route>
      <Route path="/thread/:id">
        <AuthGuard>
          <ThreadDetailPage />
        </AuthGuard>
      </Route>
      <Route path="/crews">
        <AuthGuard>
          <CrewsPage />
        </AuthGuard>
      </Route>
      <Route path="/crews/:id">
        <AuthGuard>
          <CrewDetailPage />
        </AuthGuard>
      </Route>
      <Route path="/missions">
        <AuthGuard>
          <MissionsPage />
        </AuthGuard>
      </Route>
      <Route path="/leaderboard">
        <AuthGuard>
          <LeaderboardPage />
        </AuthGuard>
      </Route>
      <Route path="/store">
        <AuthGuard>
          <StorePage />
        </AuthGuard>
      </Route>
      <Route path="/events">
        <AuthGuard>
          <EventsPage />
        </AuthGuard>
      </Route>
      <Route path="/profile/:id">
        <AuthGuard>
          <ProfilePage />
        </AuthGuard>
      </Route>
      <Route path="/bookmarks">
        <AuthGuard>
          <BookmarksPage />
        </AuthGuard>
      </Route>
      <Route path="/search">
        <AuthGuard>
          <SearchPage />
        </AuthGuard>
      </Route>
      <Route path="/notifications">
        <AuthGuard>
          <NotificationsPage />
        </AuthGuard>
      </Route>
      <Route path="/tag/:tag">
        <AuthGuard>
          <TagPage />
        </AuthGuard>
      </Route>
      <Route path="/mod">
        <AuthGuard>
          <ModPage />
        </AuthGuard>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
