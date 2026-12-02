import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  CheckCircle2,
  Film,
  ImagePlus,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Play,
  Send,
  SlidersHorizontal,
} from 'lucide-react';
import { Navbar } from './components/Navbar';
import { PortfolioLightbox } from './components/PortfolioLightbox';
import { ResilientImage, ServiceEditorialPlate } from './components/ResilientImage';
import { StudioManagerDrawer, type ManagerTab } from './components/StudioManagerDrawer';
import {
  CREATIVE_TOOLS,
  SERVICES,
  STUDIO_CONTACT,
  WHY_CHOOSE_PILLARS,
} from './data/studioContent';
import {
  PORTFOLIO_CATEGORIES,
  type PortfolioCategory,
  type PortfolioItem,
  type ShowreelConfig,
  type StudioPublicPayload,
  type StudioSettings,
} from './types';
import { extractYouTubeEmbedUrl } from './utils/media';

type FilterCategory = 'All' | PortfolioCategory;

const FALLBACK_SHOWREEL: ShowreelConfig = {
  mode: 'sample',
  title: 'SANJU VISUALS — Director & Cinematography Reel',
  description:
    'A curated visual reel space ready for your YouTube showreel link or a direct MP4 video upload from your phone.',
  youtubeUrl: '',
  videoUrl: '',
  posterUrl: '/src/assets/images/hero_sanju_cinema_1796208591604.jpg',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

export default function App() {
  const prefersReducedMotion = useReducedMotion();

  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [showreel, setShowreel] = useState<ShowreelConfig>(FALLBACK_SHOWREEL);
  const [settings, setSettings] = useState<StudioSettings>({ instagramHandle: '' });
  const [loadingStudio, setLoadingStudio] = useState(true);
  const [studioError, setStudioError] = useState('');

  const [activeCategory, setActiveCategory] = useState<FilterCategory>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Studio Manager Drawer (authToken kept strictly in React memory)
  const [managerOpen, setManagerOpen] = useState(false);
  const [managerTab, setManagerTab] = useState<ManagerTab>('portfolio');
  const [authToken, setAuthToken] = useState<string | null>(null);

  // Contact Form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactService, setContactService] = useState<string>(SERVICES[0].title);
  const [contactMessage, setContactMessage] = useState('');
  const [submittingContact, setSubmittingContact] = useState(false);
  const [contactResult, setContactResult] = useState<{
    type: 'success' | 'error';
    headline: string;
    detail: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const loadStudio = async () => {
      setLoadingStudio(true);
      setStudioError('');
      try {
        const res = await fetch('/api/studio');
        if (!res.ok) {
          throw new Error('Could not load studio portfolio.');
        }
        const data = (await res.json()) as StudioPublicPayload;
        if (!active) return;
        setPortfolio(data.portfolio);
        setShowreel(data.showreel);
        setSettings(data.settings);
      } catch {
        if (!active) return;
        setStudioError('Unable to reach studio data right now. Please refresh to try again.');
      } finally {
        if (active) setLoadingStudio(false);
      }
    };

    loadStudio();
    return () => {
      active = false;
    };
  }, []);

  const filteredPortfolio = useMemo(() => {
    if (activeCategory === 'All') return portfolio;
    return portfolio.filter((item) => item.category === activeCategory);
  }, [portfolio, activeCategory]);

  const hasSamplePlaceholders = useMemo(
    () => portfolio.some((item) => item.isSample),
    [portfolio],
  );

  const youtubeEmbedUrl = useMemo(
    () => (showreel.mode === 'youtube' ? extractYouTubeEmbedUrl(showreel.youtubeUrl) : null),
    [showreel.mode, showreel.youtubeUrl],
  );

  function openManager(tab: ManagerTab) {
    setManagerTab(tab);
    setManagerOpen(true);
  }

  function handleServiceViewProjects(category: PortfolioCategory) {
    setActiveCategory(category);
    const section = document.getElementById('portfolio');
    if (section) {
      section.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  }

  async function handleContactSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmittingContact(true);
    setContactResult(null);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactName,
          email: contactEmail,
          phone: contactPhone,
          service: contactService,
          message: contactMessage,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        note?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setContactResult({
          type: 'error',
          headline: 'Unable to send inquiry',
          detail: data.error || 'Please check your details or message us directly on WhatsApp.',
        });
        return;
      }

      setContactResult({
        type: 'success',
        headline: 'Inquiry received',
        detail: data.note || 'Your message has been saved to our Studio Inbox.',
      });
      setContactName('');
      setContactEmail('');
      setContactPhone('');
      setContactMessage('');
    } catch {
      setContactResult({
        type: 'error',
        headline: 'Connection error',
        detail: 'Could not reach the studio server. Please reach out directly via WhatsApp.',
      });
    } finally {
      setSubmittingContact(false);
    }
  }

  const fadeProps = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.15 },
        transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] as const },
      };

  return (
    <div className="min-h-screen bg-[#111111] text-[#F5F1E8]">
      <Navbar />

      <main>
        {/* 1. HOME / HERO SECTION */}
        <section id="home" className="relative flex min-h-[88vh] items-center overflow-hidden bg-[#111111]">
          <div className="absolute inset-0">
            <ResilientImage
              src="/src/assets/images/hero_sanju_cinema_1796208591604.jpg"
              alt="Cinema camera rig in warm champagne lighting at SANJU VISUALS studio"
              eager
              className="h-full w-full object-cover object-center opacity-60"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#111111] via-[#111111]/85 to-[#111111]/40"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#111111] via-transparent to-[#111111]/55"
            />
          </div>

          <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-3xl"
            >
              <p className="text-xs font-medium tracking-[0.26em] text-[#C6A66B] uppercase">
                Bandel, Hooghly · West Bengal, India
              </p>

              <h1 className="mt-4 font-serif text-5xl font-medium tracking-[0.06em] text-[#F5F1E8] sm:text-6xl lg:text-7xl">
                SANJU VISUALS
              </h1>

              <p className="mt-4 font-serif text-2xl italic leading-snug text-[#C6A66B] sm:text-3xl lg:text-4xl">
                We Capture What the Heart Remembers.
              </p>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-[#F5F1E8]/85 sm:text-lg">
                A creative visual studio crafting timeless wedding films, editorial photography, graphic design, and commercial storytelling with luxury precision.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <a
                  href="#portfolio"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 bg-[#C6A66B] px-7 py-3.5 text-xs font-semibold tracking-[0.14em] text-[#111111] uppercase whitespace-nowrap shrink-0 transition-colors duration-200 hover:bg-[#d6b981] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C6A66B]"
                >
                  <span>Explore My Work</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>

                <a
                  href="#contact"
                  className="inline-flex min-h-[48px] items-center justify-center border border-[#F5F1E8]/55 bg-[#111111]/45 px-7 py-3.5 text-xs font-semibold tracking-[0.14em] text-[#F5F1E8] uppercase whitespace-nowrap shrink-0 backdrop-blur-xs transition-colors duration-200 hover:border-[#C6A66B] hover:text-[#C6A66B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C6A66B]"
                >
                  Contact Me
                </a>
              </div>
            </motion.div>
          </div>
        </section>

        {/* 2. ABOUT ME */}
        <section id="about" className="bg-[#F5F1E8] py-20 text-[#111111] sm:py-24 lg:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div {...fadeProps} className="grid gap-12 lg:grid-cols-12 lg:items-stretch lg:gap-16">
              <div className="flex flex-col justify-between lg:col-span-7">
                <div>
                  <p className="text-xs font-semibold tracking-[0.24em] text-[#484848] uppercase">
                    01. About the Creator
                  </p>
                  <h2 className="mt-3 font-serif text-4xl font-medium tracking-tight text-[#111111] sm:text-5xl">
                    Visual Craft Rooted in Emotion &amp; Discipline
                  </h2>
                  <div className="mt-6 space-y-4 text-base leading-relaxed text-[#484848] sm:text-lg">
                    <p>
                      I am a Graphic Designer, Video Editor, and Cinematographer based in Bandel, Hooghly, West Bengal, India. Through <strong className="font-semibold text-[#111111]">SANJU VISUALS</strong>, I partner with couples, growing businesses, and creative brands to transform fleeting moments and commercial ideas into refined visual stories.
                    </p>
                    <p>
                      With hands-on experience across design, motion, and cinema production, my work balances technical precision with human warmth—combining deliberate framing, disciplined typography, and film-grade color finishing so every frame resonates long after first glance.
                    </p>
                  </div>
                </div>

                <div className="mt-10 border-t border-[#484848]/25 pt-8">
                  <h3 className="text-xs font-semibold tracking-[0.22em] text-[#484848] uppercase">
                    Core Tools &amp; Post-Production Suite
                  </h3>
                  <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                    {CREATIVE_TOOLS.map((tool) => (
                      <div key={tool.name} className="border-b border-[#484848]/15 pb-3">
                        <p className="font-serif text-xl font-medium text-[#111111]">{tool.name}</p>
                        <p className="mt-0.5 text-xs text-[#484848]">{tool.discipline}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="relative h-full min-h-[360px] overflow-hidden border border-[#484848]/20 bg-[#111111]">
                  <ResilientImage
                    src="/src/assets/images/service_video_editing_1796208591769.jpg"
                    alt="Color grading and post-production studio workstation at SANJU VISUALS"
                    className="h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#111111]/90 via-[#111111]/45 to-transparent p-6"
                  >
                    <p className="text-xs tracking-[0.2em] text-[#C6A66B] uppercase">Studio Philosophy</p>
                    <p className="mt-1 font-serif text-xl text-[#F5F1E8]">
                      Every cut, color tone, and typographic line serves the memory.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* 3. MY SERVICES */}
        <section id="services" className="bg-[#111111] py-20 text-[#F5F1E8] sm:py-24 lg:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div {...fadeProps} className="flex flex-col justify-between gap-6 border-b border-[#484848]/40 pb-8 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-semibold tracking-[0.24em] text-[#C6A66B] uppercase">
                  02. My Services
                </p>
                <h2 className="mt-3 font-serif text-4xl font-medium tracking-tight text-[#F5F1E8] sm:text-5xl">
                  Comprehensive Creative Disciplines
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-[#F5F1E8]/75">
                Eight specialized studio offerings spanning visual identity, commercial campaigns, cinema production, and heirloom wedding storytelling.
              </p>
            </motion.div>

            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {SERVICES.map((service) => (
                <article
                  key={service.id}
                  className="group flex flex-col overflow-hidden border border-[#484848]/40 bg-[#171717] transition-colors duration-200 hover:border-[#C6A66B]/70"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#111111]">
                    {service.imageUrl ? (
                      <ResilientImage
                        src={service.imageUrl}
                        alt={service.title}
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                    ) : (
                      <ServiceEditorialPlate variant={service.svgVariant ?? 'social'} />
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-xs font-medium tabular-nums tracking-[0.2em] text-[#C6A66B]">
                        {service.number}.
                      </p>
                      <h3 className="mt-1.5 font-serif text-2xl font-medium leading-snug text-[#F5F1E8]">
                        {service.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#F5F1E8]/75">
                        {service.description}
                      </p>
                    </div>

                    <div className="mt-6 border-t border-[#484848]/30 pt-4">
                      <button
                        type="button"
                        onClick={() => handleServiceViewProjects(service.targetCategory)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold tracking-[0.14em] text-[#C6A66B] uppercase whitespace-nowrap shrink-0 transition-colors hover:text-[#F5F1E8] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C6A66B]"
                      >
                        <span>View Projects</span>
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 4. MY PORTFOLIO */}
        <section id="portfolio" className="bg-[#F5F1E8] py-20 text-[#111111] sm:py-24 lg:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div {...fadeProps} className="flex flex-col justify-between gap-6 border-b border-[#484848]/25 pb-8 lg:flex-row lg:items-end">
              <div>
                <p className="text-xs font-semibold tracking-[0.24em] text-[#484848] uppercase">
                  03. My Portfolio
                </p>
                <h2 className="mt-3 font-serif text-4xl font-medium tracking-tight text-[#111111] sm:text-5xl">
                  Curated Gallery &amp; Visual Works
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => openManager('portfolio')}
                  className="inline-flex min-h-[44px] items-center gap-2 border border-[#111111] bg-[#111111] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F5F1E8] uppercase whitespace-nowrap shrink-0 transition-colors hover:bg-[#C6A66B] hover:border-[#C6A66B] hover:text-[#111111]"
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  <span>Manage &amp; Upload Work</span>
                </button>
              </div>
            </motion.div>

            {/* Category Filter Bar */}
            <div
              role="tablist"
              aria-label="Portfolio categories"
              className="mt-8 flex flex-wrap items-center gap-2"
            >
              {(['All', ...PORTFOLIO_CATEGORIES] as FilterCategory[]).map((category) => {
                const isActive = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveCategory(category)}
                    className={`min-h-[42px] px-4 py-2 text-xs font-semibold tracking-wider uppercase whitespace-nowrap shrink-0 transition-colors duration-200 ${
                      isActive
                        ? 'bg-[#111111] text-[#C6A66B]'
                        : 'border border-[#484848]/30 bg-transparent text-[#484848] hover:border-[#111111] hover:text-[#111111]'
                    }`}
                  >
                    {category === 'All' ? 'All Works' : category}
                  </button>
                );
              })}
            </div>

            {hasSamplePlaceholders && (
              <p className="mt-5 text-xs leading-relaxed text-[#484848]">
                Note: Items marked <strong className="font-semibold text-[#111111]">Sample Showcase</strong> are curated visual placeholders so you can preview the layout before uploading your own photography and design work via <button type="button" onClick={() => openManager('portfolio')} className="underline underline-offset-4 hover:text-[#111111]">Manage &amp; Upload Work</button>.
              </p>
            )}

            {/* Portfolio Grid */}
            {loadingStudio ? (
              <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((slot) => (
                  <div key={slot} className="h-80 animate-pulse border border-[#484848]/15 bg-[#EAE4D7]" />
                ))}
              </div>
            ) : studioError ? (
              <div className="mt-10 border border-[#484848]/30 bg-[#EAE4D7] p-8 text-center">
                <p className="text-sm text-[#111111]">{studioError}</p>
              </div>
            ) : filteredPortfolio.length === 0 ? (
              <div className="mt-10 border border-[#484848]/25 bg-[#EDE7DA] p-10 text-center">
                <p className="font-serif text-2xl text-[#111111]">No projects in {activeCategory} yet</p>
                <p className="mt-2 text-sm text-[#484848]">
                  Tap the upload button below to add your own photos directly from your phone.
                </p>
                <button
                  type="button"
                  onClick={() => openManager('portfolio')}
                  className="mt-5 inline-flex min-h-[44px] items-center gap-2 bg-[#111111] px-6 py-2.5 text-xs font-semibold tracking-wider text-[#F5F1E8] uppercase hover:bg-[#C6A66B] hover:text-[#111111]"
                >
                  <ImagePlus className="h-4 w-4" />
                  <span>Add Project</span>
                </button>
              </div>
            ) : (
              <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {filteredPortfolio.map((item, idx) => (
                  <article key={item.id} className="group flex flex-col border border-[#484848]/20 bg-[#FBF9F4]">
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      className="relative aspect-[4/3] w-full overflow-hidden bg-[#111111] text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
                    >
                      <ResilientImage
                        src={item.imageUrl}
                        alt={item.title}
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                    </button>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#484848]">
                          <span className="font-semibold text-[#111111]">{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{item.year}</span>
                          {item.isSample ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>Sample Showcase</span>
                            </>
                          ) : item.client ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{item.client}</span>
                            </>
                          ) : null}
                        </div>

                        <h3 className="mt-2 font-serif text-2xl font-medium leading-snug text-[#111111]">
                          <button
                            type="button"
                            onClick={() => setLightboxIndex(idx)}
                            className="text-left transition-colors hover:text-[#8E703B]"
                          >
                            {item.title}
                          </button>
                        </h3>

                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#484848]">
                          {item.description}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-[#484848]/15 pt-3">
                        <button
                          type="button"
                          onClick={() => setLightboxIndex(idx)}
                          className="text-xs font-semibold tracking-wider text-[#111111] uppercase hover:text-[#8E703B]"
                        >
                          Inspect Frame
                        </button>
                        <button
                          type="button"
                          onClick={() => openManager('portfolio')}
                          className="text-xs font-medium text-[#484848] hover:text-[#111111]"
                        >
                          Replace / Edit
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 5. SHOWREEL */}
        <section id="showreel" className="bg-[#111111] py-20 text-[#F5F1E8] sm:py-24 lg:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div {...fadeProps} className="flex flex-col justify-between gap-6 border-b border-[#484848]/40 pb-8 lg:flex-row lg:items-end">
              <div>
                <p className="text-xs font-semibold tracking-[0.24em] text-[#C6A66B] uppercase">
                  04. Showreel
                </p>
                <h2 className="mt-3 font-serif text-4xl font-medium tracking-tight text-[#F5F1E8] sm:text-5xl">
                  {showreel.title}
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#F5F1E8]/75 sm:text-base">
                  {showreel.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() => openManager('showreel')}
                className="inline-flex min-h-[44px] items-center gap-2 border border-[#C6A66B] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#C6A66B] uppercase whitespace-nowrap shrink-0 transition-colors hover:bg-[#C6A66B] hover:text-[#111111]"
              >
                <Film className="h-4 w-4" aria-hidden="true" />
                <span>Upload or Link Showreel</span>
              </button>
            </motion.div>

            <div className="mt-10 overflow-hidden border border-[#484848]/50 bg-[#0A0A0A]">
              {showreel.mode === 'youtube' && youtubeEmbedUrl ? (
                <div className="aspect-video w-full">
                  <iframe
                    src={youtubeEmbedUrl}
                    title={showreel.title}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
              ) : showreel.mode === 'video' && showreel.videoUrl ? (
                <div className="aspect-video w-full bg-black">
                  <video
                    src={showreel.videoUrl}
                    poster={showreel.posterUrl}
                    controls
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-contain"
                  />
                </div>
              ) : (
                <div className="relative aspect-video w-full overflow-hidden">
                  <ResilientImage
                    src={showreel.posterUrl}
                    alt="Showreel preview frame"
                    className="h-full w-full object-cover opacity-70"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#111111] via-[#111111]/45 to-transparent"
                  />
                  <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                    <button
                      type="button"
                      onClick={() => openManager('showreel')}
                      aria-label="Add your YouTube link or upload showreel video"
                      className="inline-flex h-16 w-16 items-center justify-center rounded-full border border-[#C6A66B] bg-[#111111]/80 text-[#C6A66B] transition-transform duration-200 hover:scale-105 hover:bg-[#C6A66B] hover:text-[#111111]"
                    >
                      <Play className="ml-0.5 h-7 w-7" />
                    </button>
                    <p className="mt-4 font-serif text-2xl text-[#F5F1E8] sm:text-3xl">
                      Showreel Space Ready
                    </p>
                    <p className="mt-2 max-w-md text-xs leading-relaxed text-[#F5F1E8]/80 sm:text-sm">
                      Paste a YouTube showreel link or upload an MP4 video directly from your Android phone to play it right here.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 6. WHY CHOOSE ME */}
        <section id="why-choose-me" className="bg-[#F5F1E8] py-20 text-[#111111] sm:py-24 lg:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div {...fadeProps} className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.24em] text-[#484848] uppercase">
                05. Why Choose Me
              </p>
              <h2 className="mt-3 font-serif text-4xl font-medium tracking-tight text-[#111111] sm:text-5xl">
                Built on Consistency, Craft &amp; Trust
              </h2>
            </motion.div>

            <div className="mt-12 grid grid-cols-1 gap-8 border-t border-[#484848]/25 pt-10 sm:grid-cols-2 lg:grid-cols-5">
              {WHY_CHOOSE_PILLARS.map((pillar) => (
                <div key={pillar.number} className="flex flex-col justify-between border-b border-[#484848]/15 pb-6 lg:border-b-0 lg:pb-0">
                  <div>
                    <p className="text-xs font-semibold tabular-nums tracking-[0.2em] text-[#8E703B]">
                      {pillar.number}.
                    </p>
                    <h3 className="mt-3 font-serif text-2xl font-medium text-[#111111]">
                      {pillar.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#484848]">
                      {pillar.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. CONTACT SECTION */}
        <section id="contact" className="bg-[#111111] py-20 text-[#F5F1E8] sm:py-24 lg:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div {...fadeProps} className="grid gap-12 lg:grid-cols-12 lg:items-stretch lg:gap-16">
              {/* Contact Information */}
              <div className="flex flex-col justify-between lg:col-span-5">
                <div>
                  <p className="text-xs font-semibold tracking-[0.24em] text-[#C6A66B] uppercase">
                    06. Contact &amp; Bookings
                  </p>
                  <h2 className="mt-3 font-serif text-4xl font-medium tracking-tight text-[#F5F1E8] sm:text-5xl">
                    Let Us Create Something Lasting
                  </h2>
                  <p className="mt-4 text-base leading-relaxed text-[#F5F1E8]/80">
                    Available across Bandel, Hooghly, Kolkata, and destinations throughout India for weddings, commercial shoots, video editing, and branding design.
                  </p>

                  <dl className="mt-8 space-y-5 border-t border-[#484848]/40 pt-8 text-sm">
                    <div className="flex items-start gap-4">
                      <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#C6A66B]" aria-hidden="true" />
                      <div>
                        <dt className="text-xs tracking-wider text-[#F5F1E8]/60 uppercase">Phone</dt>
                        <dd className="mt-0.5">
                          <a
                            href={STUDIO_CONTACT.phoneHref}
                            className="text-base font-medium tabular-nums text-[#F5F1E8] hover:text-[#C6A66B]"
                          >
                            {STUDIO_CONTACT.phoneDisplay}
                          </a>
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#C6A66B]" aria-hidden="true" />
                      <div>
                        <dt className="text-xs tracking-wider text-[#F5F1E8]/60 uppercase">WhatsApp</dt>
                        <dd className="mt-0.5">
                          <a
                            href={STUDIO_CONTACT.whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-base font-medium tabular-nums text-[#F5F1E8] hover:text-[#C6A66B]"
                          >
                            {STUDIO_CONTACT.whatsappDisplay}
                          </a>
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#C6A66B]" aria-hidden="true" />
                      <div>
                        <dt className="text-xs tracking-wider text-[#F5F1E8]/60 uppercase">Email</dt>
                        <dd className="mt-0.5">
                          <a
                            href={STUDIO_CONTACT.emailHref}
                            className="text-base font-medium text-[#F5F1E8] break-all hover:text-[#C6A66B]"
                          >
                            {STUDIO_CONTACT.email}
                          </a>
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#C6A66B]" aria-hidden="true" />
                      <div>
                        <dt className="text-xs tracking-wider text-[#F5F1E8]/60 uppercase">Studio Location</dt>
                        <dd className="mt-0.5 text-base text-[#F5F1E8]">{STUDIO_CONTACT.location}</dd>
                      </div>
                    </div>
                  </dl>
                </div>

                <div className="mt-8 pt-4">
                  <a
                    href={STUDIO_CONTACT.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 bg-[#C6A66B] px-6 py-3.5 text-xs font-semibold tracking-[0.14em] text-[#111111] uppercase transition-colors hover:bg-[#d6b981] sm:w-auto"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Chat on WhatsApp</span>
                  </a>
                </div>
              </div>

              {/* Functional Contact Form */}
              <div className="border border-[#484848]/45 bg-[#171717] p-6 sm:p-8 lg:col-span-7">
                <h3 className="font-serif text-3xl font-medium text-[#F5F1E8]">Send a Project Inquiry</h3>
                <p className="mt-2 text-sm text-[#F5F1E8]/75">
                  Share your dates, project goals, or design brief. Your inquiry is delivered directly to our Studio Inbox.
                </p>

                <form onSubmit={handleContactSubmit} className="mt-6 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-name" className="mb-1.5 block text-xs font-medium text-[#F5F1E8]/80">
                        Name *
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        minLength={2}
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Your full name"
                        className="min-h-[44px] w-full border border-[#484848] bg-[#111111] px-4 py-2.5 text-sm text-[#F5F1E8] placeholder:text-[#F5F1E8]/35 focus:border-[#C6A66B] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="contact-email" className="mb-1.5 block text-xs font-medium text-[#F5F1E8]/80">
                        Email *
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="min-h-[44px] w-full border border-[#484848] bg-[#111111] px-4 py-2.5 text-sm text-[#F5F1E8] placeholder:text-[#F5F1E8]/35 focus:border-[#C6A66B] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-phone" className="mb-1.5 block text-xs font-medium text-[#F5F1E8]/80">
                        Phone / WhatsApp *
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        required
                        minLength={6}
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="+91 98XXXXXXXX"
                        className="min-h-[44px] w-full border border-[#484848] bg-[#111111] px-4 py-2.5 text-sm text-[#F5F1E8] placeholder:text-[#F5F1E8]/35 focus:border-[#C6A66B] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="contact-service" className="mb-1.5 block text-xs font-medium text-[#F5F1E8]/80">
                        Service Required *
                      </label>
                      <select
                        id="contact-service"
                        value={contactService}
                        onChange={(e) => setContactService(e.target.value)}
                        className="min-h-[44px] w-full border border-[#484848] bg-[#111111] px-4 py-2.5 text-sm text-[#F5F1E8] focus:border-[#C6A66B] focus:outline-none"
                      >
                        {SERVICES.map((srv) => (
                          <option key={srv.id} value={srv.title}>
                            {srv.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="mb-1.5 block text-xs font-medium text-[#F5F1E8]/80">
                      Message *
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      required
                      minLength={10}
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Tell us about your event date, brand project, or editing timeline..."
                      className="w-full border border-[#484848] bg-[#111111] px-4 py-3 text-sm text-[#F5F1E8] placeholder:text-[#F5F1E8]/35 focus:border-[#C6A66B] focus:outline-none"
                    />
                  </div>

                  {contactResult && (
                    <div
                      role="status"
                      className={`flex items-start gap-3 border p-4 text-sm ${
                        contactResult.type === 'success'
                          ? 'border-[#C6A66B]/60 bg-[#C6A66B]/10 text-[#F5F1E8]'
                          : 'border-rose-500/60 bg-rose-950/40 text-rose-200'
                      }`}
                    >
                      <CheckCircle2
                        className={`mt-0.5 h-5 w-5 shrink-0 ${
                          contactResult.type === 'success' ? 'text-[#C6A66B]' : 'text-rose-400'
                        }`}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-semibold">{contactResult.headline}</p>
                        <p className="mt-0.5 text-xs leading-relaxed opacity-85">{contactResult.detail}</p>
                      </div>
                    </div>
                  )}

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={submittingContact}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 bg-[#C6A66B] px-7 py-3.5 text-xs font-semibold tracking-[0.14em] text-[#111111] uppercase transition-colors hover:bg-[#d6b981] disabled:opacity-60"
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>{submittingContact ? 'Sending Inquiry...' : 'Submit Inquiry'}</span>
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      {/* 8. FOOTER */}
      <footer className="border-t border-[#484848]/40 bg-[#0B0B0B] py-14 text-[#F5F1E8]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <p className="font-serif text-2xl font-semibold tracking-[0.16em] text-[#F5F1E8]">
                {STUDIO_CONTACT.brandName}
              </p>
              <p className="mt-2 font-serif text-lg italic text-[#C6A66B]">
                {STUDIO_CONTACT.tagline}
              </p>
              <p className="mt-3 text-sm text-[#F5F1E8]/70">{STUDIO_CONTACT.location}</p>
            </div>

            <div className="space-y-2 text-sm md:col-span-4">
              <p className="text-xs font-semibold tracking-[0.2em] text-[#C6A66B] uppercase">
                Direct Contact
              </p>
              <p>
                <a href={STUDIO_CONTACT.phoneHref} className="text-[#F5F1E8]/85 tabular-nums hover:text-[#C6A66B]">
                  Phone: {STUDIO_CONTACT.phoneDisplay}
                </a>
              </p>
              <p>
                <a href={STUDIO_CONTACT.emailHref} className="text-[#F5F1E8]/85 hover:text-[#C6A66B]">
                  Email: {STUDIO_CONTACT.email}
                </a>
              </p>
            </div>

            <div className="space-y-2.5 text-sm md:col-span-3">
              <p className="text-xs font-semibold tracking-[0.2em] text-[#C6A66B] uppercase">
                Connect &amp; Manage
              </p>
              <div className="flex flex-col items-start gap-2">
                <a
                  href={STUDIO_CONTACT.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-[#F5F1E8]/85 hover:text-[#C6A66B]"
                >
                  <MessageCircle className="h-4 w-4 text-[#C6A66B]" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>

                {settings.instagramHandle ? (
                  <a
                    href={`https://instagram.com/${settings.instagramHandle}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-[#F5F1E8]/85 hover:text-[#C6A66B]"
                  >
                    <Instagram className="h-4 w-4 text-[#C6A66B]" aria-hidden="true" />
                    <span>@{settings.instagramHandle}</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => openManager('inbox')}
                    className="inline-flex items-center gap-2 text-left text-[#F5F1E8]/65 hover:text-[#C6A66B]"
                  >
                    <Instagram className="h-4 w-4 text-[#C6A66B]/70" aria-hidden="true" />
                    <span>Instagram (Add handle)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openManager('portfolio')}
                  className="inline-flex items-center gap-2 text-left text-[#F5F1E8]/75 hover:text-[#C6A66B]"
                >
                  <SlidersHorizontal className="h-4 w-4 text-[#C6A66B]" aria-hidden="true" />
                  <span>Studio Manager</span>
                </button>
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#484848]/30 pt-6 text-xs text-[#F5F1E8]/55 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} SANJU VISUALS. All rights reserved.</p>
            <p>Graphic Design · Photography · Cinematography · West Bengal</p>
          </div>
        </div>
      </footer>

      <PortfolioLightbox
        items={filteredPortfolio}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={(nextIdx) => setLightboxIndex(nextIdx)}
      />

      <StudioManagerDrawer
        open={managerOpen}
        initialTab={managerTab}
        onClose={() => setManagerOpen(false)}
        portfolio={portfolio}
        showreel={showreel}
        settings={settings}
        authToken={authToken}
        onAuthTokenChange={setAuthToken}
        onStudioDataUpdated={(next) => {
          if (next.portfolio) setPortfolio(next.portfolio);
          if (next.showreel) setShowreel(next.showreel);
          if (next.settings) setSettings(next.settings);
        }}
      />
    </div>
  );
}
