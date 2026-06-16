"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchSiteData,
  isJourneyVisible,
  mapToCardProjects,
  type DataStore,
  type Project,
  type SiteProfile,
} from "@/lib/projects";

export function useSiteData() {
  const [store, setStore] = useState<DataStore | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchSiteData();
      setStore(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  /* Refetch when returning from /admin or switching back to this tab */
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") refetch();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [refetch]);

  const projects: Project[] = store ? mapToCardProjects(store.projects) : [];
  const profile: SiteProfile | null = store?.profile ?? null;
  const site = store?.site ?? null;
  const journey = (store?.journey ?? []).filter(isJourneyVisible);

  return {
    store,
    profile,
    site,
    journey,
    projects,
    loading,
    error,
    updated: store?.updated,
    refetch,
  };
}
