import React, { useState, useEffect } from 'react';
import Lenis from 'lenis';
import { CustomCursor } from './components/CustomCursor';
import { BackgroundShader } from './components/BackgroundShader';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { About } from './components/About';
import { Marquee } from './components/Marquee';
import { Skills } from './components/Skills';
import { WorkShowcase } from './components/WorkShowcase';
import { Gallery } from './components/Gallery';
import { AIPersonaStudio } from './components/AIPersonaStudio';
import { Journey } from './components/Journey';
import { StatusDashboard } from './components/StatusDashboard';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { Preloader } from './components/Preloader';
import { DEFAULT_SITE_SETTINGS, PROJECTS_DATA, DEFAULT_GALLERY_ITEMS, PORTRAIT_IMAGE_URL, DEFAULT_BUDGET_OPTIONS } from './data/portfolioData';
import { Project, SiteSettings, ContactMessage } from './types';

const SETTINGS_CACHE_KEY = 'mohamed_soliman_site_settings_v6';
const PROJECTS_CACHE_KEY = 'mohamed_soliman_projects_v5';

// Purge legacy cache keys from previous versions to prevent showing outdated projects
try {
  const legacyKeys = [
    'mohamed_soliman_projects_v1',
    'mohamed_soliman_projects_v2',
    'mohamed_soliman_projects_v3',
    'mohamed_soliman_projects_v4',
    'mohamed_soliman_site_settings_v1',
    'mohamed_soliman_site_settings_v2',
    'mohamed_soliman_site_settings_v3',
    'mohamed_soliman_site_settings_v4',
    'mohamed_soliman_site_settings_v5',
    'mohamed_soliman_messages_v2'
  ];
  legacyKeys.forEach((key) => localStorage.removeItem(key));
} catch {}

// Helper to safely store objects/arrays in localStorage without quota crashes
function safeSaveToLocalStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    // If quota exceeded (e.g. large base64 strings), strip massive base64 media before saving
    try {
      if (Array.isArray(value)) {
        const sanitized = value.map((item: any) => {
          if (item && typeof item === 'object') {
            const copy = { ...item };
            if (copy.videoUrl && copy.videoUrl.startsWith('data:') && copy.videoUrl.length > 200000) {
              copy.videoUrl = '';
            }
            if (copy.image && copy.image.startsWith('data:') && copy.image.length > 200000) {
              copy.image = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80';
            }
            return copy;
          }
          return item;
        });
        localStorage.setItem(key, JSON.stringify(sanitized));
      }
    } catch {
      console.warn('Unable to persist to localStorage cache');
    }
  }
}

// Helper to ensure all image URLs use the active Cloudinary account (ccnaucox) and no broken blobs
function sanitizeLoadedProjects(rawProjects: Project[]): Project[] {
  if (!Array.isArray(rawProjects) || rawProjects.length === 0) return PROJECTS_DATA;
  return rawProjects.map((p) => {
    let img = p.image || '';
    if (img.includes('qazdrpcx')) {
      img = img.replace(/qazdrpcx/g, 'ccnaucox');
    }
    if (img.startsWith('blob:')) {
      const match = PROJECTS_DATA.find((def) => def.id === p.id);
      img = match?.image || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80';
    }
    return { ...p, image: img };
  });
}

function sanitizeLoadedSettings(rawSettings: SiteSettings): SiteSettings {
  if (!rawSettings) return DEFAULT_SITE_SETTINGS;
  const settings = { ...DEFAULT_SITE_SETTINGS, ...rawSettings };
  if (settings.portraitUrl) {
    if (settings.portraitUrl.includes('qazdrpcx')) {
      settings.portraitUrl = settings.portraitUrl.replace(/qazdrpcx/g, 'ccnaucox');
    }
    if (settings.portraitUrl.startsWith('blob:')) {
      settings.portraitUrl = PORTRAIT_IMAGE_URL;
    }
  }
  if (Array.isArray(settings.galleryItems) && settings.galleryItems.length > 0) {
    settings.galleryItems = settings.galleryItems.map((g) => {
      let gImg = g.image || '';
      if (gImg.includes('qazdrpcx')) {
        gImg = gImg.replace(/qazdrpcx/g, 'ccnaucox');
      }
      if (gImg.startsWith('blob:')) {
        const defItem = DEFAULT_SITE_SETTINGS.galleryItems?.find((d) => d.id === g.id);
        gImg = defItem?.image || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80';
      }
      return { ...g, image: gImg };
    });
  } else {
    settings.galleryItems = DEFAULT_GALLERY_ITEMS;
  }

  // Sanitize budget options to guarantee new tiered ranges are applied
  if (
    !settings.budgetOptions ||
    !Array.isArray(settings.budgetOptions) ||
    settings.budgetOptions.length === 0 ||
    settings.budgetOptions.includes('< $5,000') ||
    settings.budgetOptions.includes('$5,000 - $10,000') ||
    settings.budgetOptions.includes('$10,000 - $25,000')
  ) {
    settings.budgetOptions = DEFAULT_BUDGET_OPTIONS;
  }

  return settings;
}

export default function App() {
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_CACHE_KEY);
      return saved ? sanitizeLoadedSettings(JSON.parse(saved)) : DEFAULT_SITE_SETTINGS;
    } catch {
      return DEFAULT_SITE_SETTINGS;
    }
  });

  const [projects, setProjects] = useState<Project[]>(() => {
    try {
      const saved = localStorage.getItem(PROJECTS_CACHE_KEY);
      return saved ? sanitizeLoadedProjects(JSON.parse(saved)) : PROJECTS_DATA;
    } catch {
      return PROJECTS_DATA;
    }
  });

  const [messages, setMessages] = useState<ContactMessage[]>([]);

  // Controls the instant real-time synchronization barrier
  const [isInitialSyncing, setIsInitialSyncing] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const path = window.location.pathname.toLowerCase();
    const hash = window.location.hash.toLowerCase();
    // Do not block admin dashboard routes
    if (path === '/admin' || path === '/admin/' || hash === '#admin') {
      return false;
    }
    return true;
  });

  // Ensure site always loads at the top on page open/refresh
  useEffect(() => {
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
  }, []);

  // Initialize Lenis smooth, light, and elastic fluid scroll
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1.05,
      touchMultiplier: 1.2,
      infinite: false,
    });

    (window as any).lenis = lenis;

    let animId: number;
    function raf(time: number) {
      lenis.raf(time);
      animId = requestAnimationFrame(raf);
    }
    animId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(animId);
      lenis.destroy();
      delete (window as any).lenis;
    };
  }, []);

  // Load public settings and projects from GET /api/public
  useEffect(() => {
    let isMounted = true;
    let syncSettled = false;
    const controller = new AbortController();

    // Safety timeout: Unlock UI within 1.5s max if user is offline or on slow network
    const safetyTimeout = setTimeout(() => {
      if (isMounted && !syncSettled) {
        syncSettled = true;
        setIsInitialSyncing(false);
      }
    }, 1500);

    const markSyncComplete = () => {
      if (!syncSettled && isMounted) {
        syncSettled = true;
        clearTimeout(safetyTimeout);
        setTimeout(() => {
          if (isMounted) setIsInitialSyncing(false);
        }, 120);
      }
    };

    fetch('/api/public', { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error('Public API error');
        return res.json();
      })
      .then((data) => {
        if (!isMounted || !data || typeof data !== 'object') return;

        if (data.settings && (data.settings.name || data.settings.title)) {
          const sanitized = sanitizeLoadedSettings(data.settings as SiteSettings);
          setSiteSettings(sanitized);
          safeSaveToLocalStorage(SETTINGS_CACHE_KEY, sanitized);
        }

        if (Array.isArray(data.projects) && data.projects.length > 0) {
          const sanitized = sanitizeLoadedProjects(data.projects as Project[]);
          setProjects(sanitized);
          safeSaveToLocalStorage(PROJECTS_CACHE_KEY, sanitized);
        }
      })
      .catch(() => {
        // Fallback cleanly to cached/default data
      })
      .finally(() => {
        markSyncComplete();
      });

    return () => {
      isMounted = false;
      clearTimeout(safetyTimeout);
      controller.abort();
    };
  }, []);

  const [currentRoute, setCurrentRoute] = useState<string>(() => {
    return window.location.pathname.toLowerCase();
  });

  const [currentHash, setCurrentHash] = useState<string>(() => {
    return window.location.hash.toLowerCase();
  });

  const [isAdminModalOpen, setIsAdminModalOpen] = useState<boolean>(false);

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentRoute(window.location.pathname.toLowerCase());
      setCurrentHash(window.location.hash.toLowerCase());
    };

    const handleOpenAdminEvent = () => {
      setIsAdminModalOpen(true);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') || (e.altKey && e.key.toLowerCase() === 'a')) {
        e.preventDefault();
        setIsAdminModalOpen((prev) => !prev);
      }
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    window.addEventListener('open-admin', handleOpenAdminEvent);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
      window.removeEventListener('open-admin', handleOpenAdminEvent);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const isAdminRoute =
    currentRoute === '/admin' ||
    currentRoute === '/admin/' ||
    currentHash === '#admin';

  const handleSaveSiteSettings = (newSettings: SiteSettings) => {
    const sanitized = sanitizeLoadedSettings(newSettings);
    setSiteSettings(sanitized);
    safeSaveToLocalStorage(SETTINGS_CACHE_KEY, sanitized);
  };

  const handleSaveMessages = (newMessages: ContactMessage[]) => {
    setMessages(newMessages);
  };

  const handleSendMessage = (msg: ContactMessage) => {
    setMessages((prev) => [msg, ...prev]);
  };

  const handleSaveProjects = (newProjects: Project[]) => {
    const sanitized = sanitizeLoadedProjects(newProjects);
    setProjects(sanitized);
    safeSaveToLocalStorage(PROJECTS_CACHE_KEY, sanitized);
  };

  const handleResetDefaults = () => {
    setProjects(PROJECTS_DATA);
    setSiteSettings(DEFAULT_SITE_SETTINGS);
    setMessages([]);
    localStorage.removeItem('mohamed_soliman_projects_v2');
    localStorage.removeItem('mohamed_soliman_site_settings_v1');
    localStorage.removeItem(SETTINGS_CACHE_KEY);
    localStorage.removeItem(PROJECTS_CACHE_KEY);
  };

  // Pause Lenis when admin modal is open to let user scroll cleanly inside modal
  useEffect(() => {
    if (isAdminModalOpen) {
      (window as any).lenis?.stop();
    } else {
      (window as any).lenis?.start();
    }
  }, [isAdminModalOpen]);

  const scrollToContact = () => {
    if ((window as any).lenis) {
      (window as any).lenis.scrollTo('#contact', { offset: -70, duration: 1.2 });
    } else {
      const el = document.getElementById('contact');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const scrollToAiStudio = () => {
    if ((window as any).lenis) {
      (window as any).lenis.scrollTo('#ai-studio', { offset: -70, duration: 1.2 });
    } else {
      const el = document.getElementById('ai-studio');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (isAdminRoute) {
    return (
      <div className="min-h-screen bg-[#111415] text-[#e1e3e4] font-body selection:bg-[#00e3fd] selection:text-[#001f24] overflow-x-hidden relative">
        <CustomCursor />
        <BackgroundShader />
        <AdminDashboardModal
          isOpen={true}
          isStandalonePage={true}
          onClose={() => {
            if (window.location.hash === '#admin') {
              window.location.hash = '';
              setCurrentHash('');
            } else {
              window.location.href = '/';
            }
          }}
          projects={projects}
          onSaveProjects={handleSaveProjects}
          onResetDefaults={handleResetDefaults}
          siteSettings={siteSettings}
          onSaveSiteSettings={handleSaveSiteSettings}
          messages={messages}
          onSaveMessages={handleSaveMessages}
        />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#111415] text-[#e1e3e4] font-body selection:bg-[#00e3fd] selection:text-[#001f24] overflow-x-hidden">
      {/* High-End Architectural Preloader */}
      <Preloader
        isSyncing={isInitialSyncing}
        onComplete={() => setIsInitialSyncing(false)}
      />

      {/* Custom Lag Ring Cursor */}
      <CustomCursor />

      {/* WebGL Fragment Shader Background Canvas */}
      <BackgroundShader />

      {/* Main Glassmorphic Navigation */}
      <Navbar
        onTalkClick={scrollToContact}
        onAiStudioClick={scrollToAiStudio}
        onOpenAdmin={() => setIsAdminModalOpen(true)}
      />

      {/* Content Stack */}
      <main className="relative z-10">
        <Hero onAiTalkClick={scrollToAiStudio} siteSettings={siteSettings} />
        <About siteSettings={siteSettings} />
        <Marquee />
        <Skills />
        <WorkShowcase
          projects={projects}
          onSaveProjects={handleSaveProjects}
          onResetDefaults={handleResetDefaults}
          onOpenAdmin={() => setIsAdminModalOpen(true)}
        />
        <Gallery galleryItems={Array.isArray(siteSettings.galleryItems) ? siteSettings.galleryItems : DEFAULT_GALLERY_ITEMS} />
        <AIPersonaStudio />
        <Journey />
        <StatusDashboard />
        <Contact siteSettings={siteSettings} onSendMessage={handleSendMessage} />
      </main>

      {/* Footer */}
      <Footer
        siteSettings={siteSettings}
        onOpenAdmin={() => setIsAdminModalOpen(true)}
      />

      {/* Admin Dashboard Modal (accessible directly via Admin button anywhere on site) */}
      <AdminDashboardModal
        isOpen={isAdminModalOpen}
        isStandalonePage={false}
        onClose={() => setIsAdminModalOpen(false)}
        projects={projects}
        onSaveProjects={handleSaveProjects}
        onResetDefaults={handleResetDefaults}
        siteSettings={siteSettings}
        onSaveSiteSettings={handleSaveSiteSettings}
        messages={messages}
        onSaveMessages={handleSaveMessages}
      />
    </div>
  );
}
