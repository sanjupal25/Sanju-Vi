import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Film,
  ImagePlus,
  Inbox,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  PORTFOLIO_CATEGORIES,
  type AuthStatusPayload,
  type ContactInquiry,
  type PortfolioCategory,
  type PortfolioItem,
  type ShowreelConfig,
  type ShowreelMode,
  type StudioSettings,
} from '../types';
import { extractYouTubeEmbedUrl, formatStudioDate } from '../utils/media';
import { ResilientImage } from './ResilientImage';

export type ManagerTab = 'portfolio' | 'showreel' | 'inbox';

interface StudioManagerDrawerProps {
  open: boolean;
  initialTab?: ManagerTab;
  onClose: () => void;
  portfolio: PortfolioItem[];
  showreel: ShowreelConfig;
  settings: StudioSettings;
  authToken: string | null;
  onAuthTokenChange: (token: string | null) => void;
  onStudioDataUpdated: (next: {
    portfolio?: PortfolioItem[];
    showreel?: ShowreelConfig;
    settings?: StudioSettings;
  }) => void;
}

export function StudioManagerDrawer({
  open,
  initialTab = 'portfolio',
  onClose,
  portfolio,
  showreel,
  settings,
  authToken,
  onAuthTokenChange,
  onStudioDataUpdated,
}: StudioManagerDrawerProps) {
  const [activeTab, setActiveTab] = useState<ManagerTab>(initialTab);
  const [authStatus, setAuthStatus] = useState<AuthStatusPayload | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Portfolio editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [projTitle, setProjTitle] = useState('');
  const [projCategory, setProjCategory] = useState<PortfolioCategory>('Photography');
  const [projDescription, setProjDescription] = useState('');
  const [projYear, setProjYear] = useState(String(new Date().getFullYear()));
  const [projClient, setProjClient] = useState('');
  const [projImageUrl, setProjImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingProject, setSavingProject] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Showreel editor state
  const [reelMode, setReelMode] = useState<ShowreelMode>(showreel.mode);
  const [reelTitle, setReelTitle] = useState(showreel.title);
  const [reelDesc, setReelDesc] = useState(showreel.description);
  const [reelYoutubeUrl, setReelYoutubeUrl] = useState(showreel.youtubeUrl);
  const [reelVideoUrl, setReelVideoUrl] = useState(showreel.videoUrl);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [savingShowreel, setSavingShowreel] = useState(false);

  // Inquiries & Instagram settings state
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [loadingInquiries, setLoadingInquiries] = useState(false);
  const [instagramInput, setInstagramInput] = useState(settings.instagramHandle);
  const [savingSettings, setSavingSettings] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setFeedback(null);
    }
  }, [open, initialTab]);

  useEffect(() => {
    setReelMode(showreel.mode);
    setReelTitle(showreel.title);
    setReelDesc(showreel.description);
    setReelYoutubeUrl(showreel.youtubeUrl);
    setReelVideoUrl(showreel.videoUrl);
  }, [showreel]);

  useEffect(() => {
    setInstagramInput(settings.instagramHandle);
  }, [settings.instagramHandle]);

  useEffect(() => {
    if (!open) return;

    const loadAuthStatus = async () => {
      try {
        const res = await fetch('/api/auth/status', {
          headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        });
        if (!res.ok) return;
        const data = (await res.json()) as AuthStatusPayload;
        setAuthStatus(data);
        if (authToken && !data.authenticated) {
          onAuthTokenChange(null);
        }
      } catch {
        // Ignore transient network check errors
      }
    };

    loadAuthStatus();
  }, [open, authToken, onAuthTokenChange]);

  useEffect(() => {
    if (!open || !authToken || activeTab !== 'inbox') return;

    const fetchInquiries = async () => {
      setLoadingInquiries(true);
      try {
        const res = await fetch('/api/inquiries', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.status === 401) {
          onAuthTokenChange(null);
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as { inquiries: ContactInquiry[] };
          setInquiries(data.inquiries);
        }
      } finally {
        setLoadingInquiries(false);
      }
    };

    fetchInquiries();
  }, [open, authToken, activeTab, onAuthTokenChange]);

  if (!open) return null;

  const isSignedIn = Boolean(authToken && authStatus?.authenticated !== false);

  async function handleSetupPasscode(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    if (passcodeInput.length < 6) {
      setAuthError('Passcode must be at least 6 characters.');
      return;
    }
    if (passcodeInput !== confirmPasscodeInput) {
      setAuthError('Passcodes do not match.');
      return;
    }

    setAuthBusy(true);
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Could not create passcode.');
        return;
      }
      onAuthTokenChange(data.token);
      setPasscodeInput('');
      setConfirmPasscodeInput('');
      setAuthStatus({ needsSetup: false, usesEnvPasscode: false, authenticated: true });
    } catch {
      setAuthError('Network error while saving passcode.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    if (!passcodeInput) {
      setAuthError('Please enter your Studio passcode.');
      return;
    }

    setAuthBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Incorrect passcode.');
        return;
      }
      onAuthTokenChange(data.token);
      setPasscodeInput('');
      setAuthStatus((prev) => (prev ? { ...prev, authenticated: true } : { needsSetup: false, usesEnvPasscode: false, authenticated: true }));
    } catch {
      setAuthError('Network error during sign-in.');
    } finally {
      setAuthBusy(false);
    }
  }

  function startNewProject() {
    setEditingId(null);
    setProjTitle('');
    setProjCategory('Photography');
    setProjDescription('');
    setProjYear(String(new Date().getFullYear()));
    setProjClient('');
    setProjImageUrl('');
    setShowProjectForm(true);
    setFeedback(null);
  }

  function startEditProject(item: PortfolioItem) {
    setEditingId(item.id);
    setProjTitle(item.title);
    setProjCategory(item.category);
    setProjDescription(item.description);
    setProjYear(item.year);
    setProjClient(item.isSample ? '' : item.client || '');
    setProjImageUrl(item.imageUrl);
    setShowProjectForm(true);
    setFeedback(null);
  }

  async function uploadMediaFile(file: File, kind: 'image' | 'video'): Promise<string | null> {
    if (!authToken) return null;
    const formData = new FormData();
    formData.append('file', file);

    if (kind === 'image') setUploadingImage(true);
    else setUploadingVideo(true);

    setFeedback(null);
    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
        body: formData,
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (res.status === 401) {
        onAuthTokenChange(null);
        return null;
      }
      if (!res.ok || !data.url) {
        setFeedback({ type: 'error', text: data.error || 'Upload failed.' });
        return null;
      }
      return data.url;
    } catch {
      setFeedback({ type: 'error', text: 'Upload failed due to a connection error.' });
      return null;
    } finally {
      if (kind === 'image') setUploadingImage(false);
      else setUploadingVideo(false);
    }
  }

  async function handleSaveProject(e: FormEvent) {
    e.preventDefault();
    if (!authToken) return;
    if (!projImageUrl) {
      setFeedback({ type: 'error', text: 'Please select an image from your phone first.' });
      return;
    }

    setSavingProject(true);
    setFeedback(null);

    try {
      const endpoint = editingId ? `/api/portfolio/${editingId}` : '/api/portfolio';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          title: projTitle,
          category: projCategory,
          description: projDescription,
          imageUrl: projImageUrl,
          year: projYear,
          client: projClient,
        }),
      });

      if (res.status === 401) {
        onAuthTokenChange(null);
        return;
      }

      const data = (await res.json()) as { item?: PortfolioItem; error?: string };
      if (!res.ok || !data.item) {
        setFeedback({ type: 'error', text: data.error || 'Could not save project.' });
        return;
      }

      const nextPortfolio = editingId
        ? portfolio.map((p) => (p.id === editingId ? data.item! : p))
        : [data.item, ...portfolio];

      onStudioDataUpdated({ portfolio: nextPortfolio });
      setShowProjectForm(false);
      setEditingId(null);
      setFeedback({
        type: 'success',
        text: editingId ? 'Project updated and live on your portfolio.' : 'New project added to your portfolio.',
      });
    } catch {
      setFeedback({ type: 'error', text: 'Failed to save project.' });
    } finally {
      setSavingProject(false);
    }
  }

  async function handleDeleteProject(id: string) {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/portfolio/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        onAuthTokenChange(null);
        return;
      }
      if (!res.ok) {
        setFeedback({ type: 'error', text: 'Could not remove project.' });
        return;
      }
      onStudioDataUpdated({ portfolio: portfolio.filter((item) => item.id !== id) });
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', text: 'Project removed from portfolio.' });
    } catch {
      setFeedback({ type: 'error', text: 'Network error while deleting project.' });
    }
  }

  async function handleSaveShowreel(e: FormEvent) {
    e.preventDefault();
    if (!authToken) return;
    if (reelMode === 'youtube' && !extractYouTubeEmbedUrl(reelYoutubeUrl)) {
      setFeedback({ type: 'error', text: 'Please enter a valid YouTube video URL.' });
      return;
    }
    if (reelMode === 'video' && !reelVideoUrl) {
      setFeedback({ type: 'error', text: 'Please upload a video file or paste an MP4 URL.' });
      return;
    }

    setSavingShowreel(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/showreel', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          mode: reelMode,
          title: reelTitle,
          description: reelDesc,
          youtubeUrl: reelYoutubeUrl,
          videoUrl: reelVideoUrl,
          posterUrl: showreel.posterUrl,
        }),
      });
      if (res.status === 401) {
        onAuthTokenChange(null);
        return;
      }
      const data = (await res.json()) as { showreel?: ShowreelConfig; error?: string };
      if (!res.ok || !data.showreel) {
        setFeedback({ type: 'error', text: data.error || 'Could not update showreel.' });
        return;
      }
      onStudioDataUpdated({ showreel: data.showreel });
      setFeedback({ type: 'success', text: 'Showreel updated live on your website.' });
    } catch {
      setFeedback({ type: 'error', text: 'Network error while updating showreel.' });
    } finally {
      setSavingShowreel(false);
    }
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    if (!authToken) return;
    setSavingSettings(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ instagramHandle: instagramInput }),
      });
      if (res.status === 401) {
        onAuthTokenChange(null);
        return;
      }
      const data = (await res.json()) as { settings?: StudioSettings; error?: string };
      if (!res.ok || !data.settings) {
        setFeedback({ type: 'error', text: data.error || 'Could not save Instagram handle.' });
        return;
      }
      onStudioDataUpdated({ settings: data.settings });
      setFeedback({ type: 'success', text: 'Instagram username updated.' });
    } catch {
      setFeedback({ type: 'error', text: 'Failed to update settings.' });
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleDeleteInquiry(id: string) {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/inquiries/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        setInquiries((prev) => prev.filter((item) => item.id !== id));
      }
    } catch {
      // Ignore error
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111111]/85 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Studio Manager"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-2xl flex-col border-l border-[#484848]/50 bg-[#141414] text-[#F5F1E8]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#484848]/40 px-4 py-4 sm:px-6">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-[#C6A66B] uppercase">Android Studio Manager</p>
            <h2 className="font-serif text-2xl font-medium text-[#F5F1E8]">SANJU VISUALS</h2>
          </div>

          <div className="flex items-center gap-2">
            {isSignedIn && (
              <button
                type="button"
                onClick={() => onAuthTokenChange(null)}
                className="inline-flex min-h-[44px] items-center gap-1.5 border border-[#484848]/60 px-3 py-2 text-xs font-medium text-[#F5F1E8]/80 transition-colors hover:border-[#C6A66B] hover:text-[#C6A66B]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Lock</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Studio Manager"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#F5F1E8] transition-colors hover:text-[#C6A66B]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Auth Gate or Tabs */}
        {!isSignedIn ? (
          <div className="flex flex-1 flex-col justify-center px-6 py-8 sm:px-10">
            <div className="mx-auto w-full max-w-md border border-[#484848]/50 bg-[#1A1A1A] p-6 sm:p-8">
              <div className="mb-5 flex items-center gap-3 text-[#C6A66B]">
                <Lock className="h-5 w-5" />
                <span className="text-xs font-semibold tracking-[0.2em] uppercase">
                  {authStatus?.needsSetup ? 'First-Time Studio Setup' : 'Owner Sign In'}
                </span>
              </div>

              {authStatus?.needsSetup ? (
                <form onSubmit={handleSetupPasscode} className="space-y-4">
                  <h3 className="font-serif text-2xl text-[#F5F1E8]">Create Your Studio Passcode</h3>
                  <p className="text-sm leading-relaxed text-[#F5F1E8]/75">
                    Set a private passcode to add, replace, or remove portfolio photos, update your showreel, and read client messages from your phone.
                  </p>

                  <div>
                    <label htmlFor="setup-passcode" className="mb-1.5 block text-xs font-medium text-[#F5F1E8]/80">
                      New Passcode (minimum 6 characters)
                    </label>
                    <input
                      id="setup-passcode"
                      type="password"
                      required
                      minLength={6}
                      value={passcodeInput}
                      onChange={(e) => setPasscodeInput(e.target.value)}
                      placeholder="Enter passcode"
                      className="min-h-[44px] w-full border border-[#484848] bg-[#111111] px-3.5 py-2.5 text-sm text-[#F5F1E8] focus:border-[#C6A66B] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="setup-confirm" className="mb-1.5 block text-xs font-medium text-[#F5F1E8]/80">
                      Confirm Passcode
                    </label>
                    <input
                      id="setup-confirm"
                      type="password"
                      required
                      minLength={6}
                      value={confirmPasscodeInput}
                      onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                      placeholder="Re-enter passcode"
                      className="min-h-[44px] w-full border border-[#484848] bg-[#111111] px-3.5 py-2.5 text-sm text-[#F5F1E8] focus:border-[#C6A66B] focus:outline-none"
                    />
                  </div>

                  {authError && (
                    <p role="alert" className="text-xs font-medium text-rose-400">
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={authBusy}
                    className="min-h-[44px] w-full bg-[#C6A66B] px-5 py-3 text-xs font-semibold tracking-wider text-[#111111] uppercase transition-colors hover:bg-[#d6b981] disabled:opacity-60"
                  >
                    {authBusy ? 'Saving Passcode...' : 'Create Passcode & Open Studio'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleLogin} className="space-y-4">
                  <h3 className="font-serif text-2xl text-[#F5F1E8]">Unlock Studio Manager</h3>
                  <p className="text-sm leading-relaxed text-[#F5F1E8]/75">
                    Enter your studio passcode to upload work from your Android gallery, update your YouTube showreel, or check messages.
                  </p>

                  <div>
                    <label htmlFor="login-passcode" className="mb-1.5 block text-xs font-medium text-[#F5F1E8]/80">
                      Studio Passcode
                    </label>
                    <input
                      id="login-passcode"
                      type="password"
                      required
                      value={passcodeInput}
                      onChange={(e) => setPasscodeInput(e.target.value)}
                      placeholder="Enter your passcode"
                      className="min-h-[44px] w-full border border-[#484848] bg-[#111111] px-3.5 py-2.5 text-sm text-[#F5F1E8] focus:border-[#C6A66B] focus:outline-none"
                    />
                  </div>

                  {authError && (
                    <p role="alert" className="text-xs font-medium text-rose-400">
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={authBusy}
                    className="min-h-[44px] w-full bg-[#C6A66B] px-5 py-3 text-xs font-semibold tracking-wider text-[#111111] uppercase transition-colors hover:bg-[#d6b981] disabled:opacity-60"
                  >
                    {authBusy ? 'Verifying...' : 'Unlock Studio'}
                  </button>
                </form>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="flex border-b border-[#484848]/40 bg-[#181818] px-4 sm:px-6">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('portfolio');
                  setFeedback(null);
                }}
                className={`flex min-h-[48px] items-center gap-2 border-b-2 px-4 text-xs font-semibold tracking-wider uppercase whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === 'portfolio'
                    ? 'border-[#C6A66B] text-[#C6A66B]'
                    : 'border-transparent text-[#F5F1E8]/65 hover:text-[#F5F1E8]'
                }`}
              >
                <ImagePlus className="h-4 w-4" />
                <span>Portfolio</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('showreel');
                  setFeedback(null);
                }}
                className={`flex min-h-[48px] items-center gap-2 border-b-2 px-4 text-xs font-semibold tracking-wider uppercase whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === 'showreel'
                    ? 'border-[#C6A66B] text-[#C6A66B]'
                    : 'border-transparent text-[#F5F1E8]/65 hover:text-[#F5F1E8]'
                }`}
              >
                <Film className="h-4 w-4" />
                <span>Showreel</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('inbox');
                  setFeedback(null);
                }}
                className={`flex min-h-[48px] items-center gap-2 border-b-2 px-4 text-xs font-semibold tracking-wider uppercase whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === 'inbox'
                    ? 'border-[#C6A66B] text-[#C6A66B]'
                    : 'border-transparent text-[#F5F1E8]/65 hover:text-[#F5F1E8]'
                }`}
              >
                <Inbox className="h-4 w-4" />
                <span>Inquiries &amp; Links</span>
              </button>
            </div>

            {/* Feedback Banner */}
            {feedback && (
              <div
                role="status"
                className={`mx-4 mt-4 flex items-center justify-between border px-4 py-3 text-xs sm:mx-6 ${
                  feedback.type === 'success'
                    ? 'border-[#C6A66B]/60 bg-[#C6A66B]/10 text-[#F5F1E8]'
                    : 'border-rose-500/60 bg-rose-950/40 text-rose-200'
                }`}
              >
                <span>{feedback.text}</span>
                <button type="button" onClick={() => setFeedback(null)} aria-label="Dismiss message" className="ml-3">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
              {activeTab === 'portfolio' && (
                <div className="space-y-5">
                  {!showProjectForm ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-sm text-[#F5F1E8]/75">
                          Tap <strong className="text-[#F5F1E8]">Add Project</strong> to upload photos from your Android phone, or replace sample cards below.
                        </p>
                        <button
                          type="button"
                          onClick={startNewProject}
                          className="inline-flex min-h-[44px] items-center gap-2 bg-[#C6A66B] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#111111] uppercase whitespace-nowrap shrink-0 transition-colors hover:bg-[#d6b981]"
                        >
                          <Plus className="h-4 w-4" />
                          <span>Add Project</span>
                        </button>
                      </div>

                      <div className="space-y-3">
                        {portfolio.map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-col gap-4 border border-[#484848]/40 bg-[#1A1A1A] p-3.5 sm:flex-row sm:items-center"
                          >
                            <div className="h-24 w-full shrink-0 overflow-hidden bg-[#111111] sm:h-20 sm:w-28">
                              <ResilientImage src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 text-xs text-[#C6A66B]">
                                <span>{item.category}</span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">{item.year}</span>
                                {item.isSample && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-[#F5F1E8]/60">Sample Placeholder</span>
                                  </>
                                )}
                              </div>
                              <h3 className="mt-1 truncate font-serif text-lg text-[#F5F1E8]">{item.title}</h3>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => startEditProject(item)}
                                className="inline-flex min-h-[44px] items-center gap-1.5 border border-[#484848]/70 px-3.5 py-2 text-xs font-medium text-[#F5F1E8] transition-colors hover:border-[#C6A66B] hover:text-[#C6A66B]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                <span>Replace / Edit</span>
                              </button>

                              {confirmDeleteId === item.id ? (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteProject(item.id)}
                                  className="inline-flex min-h-[44px] items-center gap-1 bg-rose-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-600"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  <span>Confirm</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(item.id)}
                                  aria-label={`Remove ${item.title}`}
                                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#484848]/70 text-[#F5F1E8]/75 transition-colors hover:border-rose-500 hover:text-rose-400"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <form onSubmit={handleSaveProject} className="space-y-4">
                      <div className="flex items-center justify-between border-b border-[#484848]/40 pb-3">
                        <h3 className="font-serif text-2xl text-[#F5F1E8]">
                          {editingId ? 'Replace or Edit Project' : 'Add New Portfolio Project'}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setShowProjectForm(false)}
                          className="text-xs font-medium text-[#F5F1E8]/70 hover:text-[#C6A66B]"
                        >
                          Back to list
                        </button>
                      </div>

                      {/* Mobile Gallery Upload Box */}
                      <div>
                        <label className="mb-2 block text-xs font-medium text-[#F5F1E8]/80">
                          Project Image (JPG, PNG, WebP — Max 30 MB)
                        </label>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                          {projImageUrl && (
                            <div className="h-28 w-40 shrink-0 overflow-hidden border border-[#484848] bg-[#111111]">
                              <ResilientImage src={projImageUrl} alt="Preview" className="h-full w-full object-cover" eager />
                            </div>
                          )}

                          <label className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 border border-dashed border-[#C6A66B]/70 bg-[#1B1A17] px-5 py-3 text-xs font-semibold tracking-wider text-[#C6A66B] uppercase transition-colors hover:bg-[#C6A66B]/10">
                            <Upload className="h-4 w-4" />
                            <span>{uploadingImage ? 'Uploading Photo...' : projImageUrl ? 'Choose Different Photo' : 'Upload Photo from Phone'}</span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/avif"
                              className="sr-only"
                              disabled={uploadingImage}
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const uploadedUrl = await uploadMediaFile(file, 'image');
                                if (uploadedUrl) setProjImageUrl(uploadedUrl);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor="proj-title" className="mb-1.5 block text-xs font-medium text-[#F5F1E8]/80">
                            Project Title *
                          </label>
                          <input
                            id="proj-title"
                            type="text"
                            required
                            value={projTitle}
                            onChange={(e) => setProjTitle(e.target.value)}
                            placeholder="e.g., Hooghly Heritage Wedding Film"
                            className="min-h-[44px] w-full border border-[#484848] bg-[#111111] px-3.5 py-2.5 text-sm text-[#F5F1E8] focus:border-[#C6A66B] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label htmlFor="proj-category" className="mb-1.5 block text-xs font-medium text-[#F5F1E8]/80">
                            Category *
                          </label>
                          <select
                            id="proj-category"
                            value={projCategory}
                            onChange={(e) => setProjCategory(e.target.value as PortfolioCategory)}
                            className="min-h-[44px] w-full border border-[#484848] bg-[#111111] px-3.5 py-2.5 text-sm text-[#F5F1E8] focus:border-[#C6A66B] focus:outline-none"
                          >
                            {PORTFOLIO_CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor="proj-client" className="mb-1.5 block text-xs font-medium text-[#F5F1E8]/80">
                            Client / Brand (optional)
                          </label>
                          <input
                            id="proj-client"
                            type="text"
                            value={projClient}
                            onChange={(e) => setProjClient(e.target.value)}
                            placeholder="e.g., Roy Jewellery House"
                            className="min-h-[44px] w-full border border-[#484848] bg-[#111111] px-3.5 py-2.5 text-sm text-[#F5F1E8] focus:border-[#C6A66B] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label htmlFor="proj-year" className="mb-1.5 block text-xs font-medium text-[#F5F1E8]/80">
                            Year
                          </label>
                          <input
                            id="proj-year"
                            type="text"
                            value={projYear}
                            onChange={(e) => setProjYear(e.target.value)}
                            placeholder="2026"
                            className="min-h-[44px] w-full border border-[#484848] bg-[#111111] px-3.5 py-2.5 text-sm text-[#F5F1E8] tabular-nums focus:border-[#C6A66B] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="proj-desc" className="mb-1.5 block text-xs font-medium text-[#F5F1E8]/80">
                          Short Story / Description
                        </label>
                        <textarea
                          id="proj-desc"
                          rows={3}
                          value={projDescription}
                          onChange={(e) => setProjDescription(e.target.value)}
                          placeholder="Describe the creative concept, shoot location, or tools used..."
                          className="w-full border border-[#484848] bg-[#111111] px-3.5 py-2.5 text-sm text-[#F5F1E8] focus:border-[#C6A66B] focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <button
                          type="submit"
                          disabled={savingProject || uploadingImage}
                          className="min-h-[44px] bg-[#C6A66B] px-6 py-2.5 text-xs font-semibold tracking-wider text-[#111111] uppercase transition-colors hover:bg-[#d6b981] disabled:opacity-60"
                        >
                          {savingProject ? 'Saving...' : editingId ? 'Save Changes' : 'Publish to Portfolio'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowProjectForm(false)}
                          className="min-h-[44px] border border-[#484848] px-5 py-2.5 text-xs font-medium text-[#F5F1E8]/80 hover:border-[#F5F1E8]"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {activeTab === 'showreel' && (
                <form onSubmit={handleSaveShowreel} className="space-y-5">
                  <div>
                    <p className="mb-2 text-xs font-medium text-[#F5F1E8]/80">Showreel Source</p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {[
                        { id: 'youtube' as ShowreelMode, label: 'YouTube Video Link' },
                        { id: 'video' as ShowreelMode, label: 'Upload / Video URL' },
                        { id: 'sample' as ShowreelMode, label: 'Sample Frame' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setReelMode(opt.id)}
                          className={`min-h-[44px] border px-3 py-2 text-xs font-semibold tracking-wide transition-colors ${
                            reelMode === opt.id
                              ? 'border-[#C6A66B] bg-[#C6A66B]/15 text-[#C6A66B]'
                              : 'border-[#484848] bg-[#1A1A1A] text-[#F5F1E8]/75 hover:border-[#F5F1E8]/50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {reelMode === 'youtube' && (
                    <div>
                      <label htmlFor="reel-yt" className="mb-1.5 block text-xs font-medium text-[#F5F1E8]/80">
                        YouTube Video URL *
                      </label>
                      <input
                        id="reel-yt"
                        type="url"
                        required
                        value={reelYoutubeUrl}
                        onChange={(e) => setReelYoutubeUrl(e.target.value)}
                        placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                        className="min-h-[44px] w-full border border-[#484848] bg-[#111111] px-3.5 py-2.5 text-sm text-[#F5F1E8] focus:border-[#C6A66B] focus:outline-none"
                      />
                      <p className="mt-1.5 text-xs text-[#F5F1E8]/60">
                        Supports standard YouTube links, Shorts, and share links from the Android YouTube app.
                      </p>
                    </div>
                  )}

                  {reelMode === 'video' && (
                    <div className="space-y-3">
                      <label className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 border border-dashed border-[#C6A66B]/70 bg-[#1B1A17] px-5 py-3 text-xs font-semibold tracking-wider text-[#C6A66B] uppercase transition-colors hover:bg-[#C6A66B]/10">
                        <Upload className="h-4 w-4" />
                        <span>{uploadingVideo ? 'Uploading Video...' : 'Upload MP4 / WebM Video (Max 30 MB)'}</span>
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/quicktime"
                          className="sr-only"
                          disabled={uploadingVideo}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const uploadedUrl = await uploadMediaFile(file, 'video');
                            if (uploadedUrl) setReelVideoUrl(uploadedUrl);
                            e.target.value = '';
                          }}
                        />
                      </label>

                      <div>
                        <label htmlFor="reel-video-url" className="mb-1.5 block text-xs font-medium text-[#F5F1E8]/80">
                          Or Paste Direct Video URL (.mp4 / .webm)
                        </label>
                        <input
                          id="reel-video-url"
                          type="text"
                          value={reelVideoUrl}
                          onChange={(e) => setReelVideoUrl(e.target.value)}
                          placeholder="https://... or uploaded video path"
                          className="min-h-[44px] w-full border border-[#484848] bg-[#111111] px-3.5 py-2.5 text-sm text-[#F5F1E8] focus:border-[#C6A66B] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="reel-title" className="mb-1.5 block text-xs font-medium text-[#F5F1E8]/80">
                      Showreel Heading
                    </label>
                    <input
                      id="reel-title"
                      type="text"
                      value={reelTitle}
                      onChange={(e) => setReelTitle(e.target.value)}
                      className="min-h-[44px] w-full border border-[#484848] bg-[#111111] px-3.5 py-2.5 text-sm text-[#F5F1E8] focus:border-[#C6A66B] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="reel-desc" className="mb-1.5 block text-xs font-medium text-[#F5F1E8]/80">
                      Showreel Description
                    </label>
                    <textarea
                      id="reel-desc"
                      rows={3}
                      value={reelDesc}
                      onChange={(e) => setReelDesc(e.target.value)}
                      className="w-full border border-[#484848] bg-[#111111] px-3.5 py-2.5 text-sm text-[#F5F1E8] focus:border-[#C6A66B] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingShowreel || uploadingVideo}
                    className="min-h-[44px] bg-[#C6A66B] px-6 py-3 text-xs font-semibold tracking-wider text-[#111111] uppercase transition-colors hover:bg-[#d6b981] disabled:opacity-60"
                  >
                    {savingShowreel ? 'Updating Showreel...' : 'Save Showreel'}
                  </button>
                </form>
              )}

              {activeTab === 'inbox' && (
                <div className="space-y-6">
                  {/* Instagram Handle Settings */}
                  <form onSubmit={handleSaveSettings} className="border border-[#484848]/40 bg-[#1A1A1A] p-4">
                    <h3 className="font-serif text-xl text-[#F5F1E8]">Instagram Profile</h3>
                    <p className="mt-1 text-xs text-[#F5F1E8]/70">
                      Add your Instagram username whenever you are ready to link it in the website footer.
                    </p>
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={instagramInput}
                        onChange={(e) => setInstagramInput(e.target.value)}
                        placeholder="e.g., sanjuvisuals.official"
                        className="min-h-[44px] flex-1 border border-[#484848] bg-[#111111] px-3.5 py-2 text-sm text-[#F5F1E8] focus:border-[#C6A66B] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={savingSettings}
                        className="min-h-[44px] bg-[#C6A66B] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#111111] uppercase whitespace-nowrap shrink-0 hover:bg-[#d6b981]"
                      >
                        {savingSettings ? 'Saving...' : 'Save Handle'}
                      </button>
                    </div>
                  </form>

                  {/* Client Contact Inquiries */}
                  <div>
                    <h3 className="font-serif text-xl text-[#F5F1E8]">Client Inquiries</h3>
                    <p className="mt-1 text-xs text-[#F5F1E8]/70">
                      Messages submitted from your website contact form appear here immediately.
                    </p>

                    {loadingInquiries ? (
                      <p className="mt-4 text-sm text-[#F5F1E8]/60">Loading inquiries...</p>
                    ) : inquiries.length === 0 ? (
                      <div className="mt-4 border border-[#484848]/40 bg-[#1A1A1A] p-6 text-center text-sm text-[#F5F1E8]/65">
                        No client inquiries yet. When someone submits the contact form, their message will appear here.
                      </div>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {inquiries.map((inq) => (
                          <div key={inq.id} className="border border-[#484848]/40 bg-[#1A1A1A] p-4">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <h4 className="font-serif text-lg text-[#F5F1E8]">{inq.name}</h4>
                                <p className="text-xs text-[#C6A66B]">
                                  {inq.service} · {formatStudioDate(inq.createdAt)}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteInquiry(inq.id)}
                                aria-label={`Delete inquiry from ${inq.name}`}
                                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center text-[#F5F1E8]/60 hover:text-rose-400"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>

                            <p className="mt-3 text-sm leading-relaxed text-[#F5F1E8]/85">{inq.message}</p>

                            <div className="mt-4 flex flex-wrap gap-2">
                              <a
                                href={`https://wa.me/${inq.phone.replace(/[^0-9]/g, '')}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[40px] items-center gap-1.5 bg-[#C6A66B] px-3.5 py-2 text-xs font-semibold text-[#111111]"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                <span>WhatsApp {inq.phone}</span>
                              </a>
                              <a
                                href={`mailto:${inq.email}`}
                                className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#484848] px-3.5 py-2 text-xs font-medium text-[#F5F1E8]"
                              >
                                <Mail className="h-3.5 w-3.5" />
                                <span>{inq.email}</span>
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
