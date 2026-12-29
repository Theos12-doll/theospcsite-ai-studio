import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { DEFAULT_SERVICE_CATALOG, DEFAULT_SITE_SETTINGS } from '../data/defaults';
import { fetchCommunityEvents, fetchServiceCatalog, fetchSiteSettings } from '../services/db';
import type { CommunityEvent, ServiceCatalogItem, SiteSettings } from '../types/models';

interface SiteContextValue {
  settings: SiteSettings;
  services: ServiceCatalogItem[];
  events: CommunityEvent[];
  loading: boolean;
  refreshSiteData: () => Promise<void>;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export function SiteProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [services, setServices] = useState<ServiceCatalogItem[]>(
    DEFAULT_SERVICE_CATALOG.map((item, idx) => ({ id: `default-${idx}`, ...item }))
  );
  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshSiteData = useCallback(async () => {
    try {
      const [s, svc, ev] = await Promise.all([
        fetchSiteSettings(),
        fetchServiceCatalog(),
        fetchCommunityEvents(30),
      ]);
      setSettings(s);
      setServices(svc);
      setEvents(ev.filter((e) => e.status !== 'DRAFT'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSiteData();
  }, [refreshSiteData]);

  return (
    <SiteContext.Provider value={{ settings, services, events, loading, refreshSiteData }}>
      {children}
    </SiteContext.Provider>
  );
}

export function useSite(): SiteContextValue {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside SiteProvider');
  return ctx;
}
