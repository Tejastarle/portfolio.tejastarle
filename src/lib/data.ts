import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { fallbackContent } from "@/content/fallback";
import type { Certification, Experience, Post, Project } from "@/lib/types";

import { supabaseAnonKey, supabaseConfigured, supabaseUrl } from "@/lib/supabase/env";

export const hasSupabase = supabaseConfigured;

/**
 * Anonymous read-only client. Public tables are exposed through RLS
 * "published = true" policies, so this never needs a session.
 */
function readClient() {
  return createSupabaseClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
  });
}

const localProjects = () =>
  fallbackContent.projects
    .filter((p) => p.published)
    .sort((a, b) => a.sort_order - b.sort_order);

export async function getProjects(): Promise<Project[]> {
  if (!hasSupabase) return localProjects();

  try {
    const { data, error } = await readClient()
      .from("projects")
      .select("*")
      .eq("published", true)
      .order("sort_order", { ascending: true });
    if (error || !data?.length) return localProjects();
    return data as Project[];
  } catch {
    return localProjects();
  }
}

export async function getProject(slug: string): Promise<Project | null> {
  const all = await getProjects();
  return all.find((p) => p.slug === slug) ?? null;
}

export async function getExperience(): Promise<Experience[]> {
  if (!hasSupabase) return fallbackContent.experience;

  try {
    const { data, error } = await readClient()
      .from("experience")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error || !data?.length) return fallbackContent.experience;
    return data as Experience[];
  } catch {
    return fallbackContent.experience;
  }
}

export async function getCertifications(): Promise<Certification[]> {
  if (!hasSupabase) return fallbackContent.certifications;

  try {
    const { data, error } = await readClient()
      .from("certifications")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error || !data?.length) return fallbackContent.certifications;
    return data as Certification[];
  } catch {
    return fallbackContent.certifications;
  }
}

export async function getPosts(): Promise<Post[]> {
  if (!hasSupabase) return fallbackContent.posts;

  try {
    const { data, error } = await readClient()
      .from("posts")
      .select("*")
      .eq("published", true)
      .order("published_at", { ascending: false });
    if (error || !data?.length) return fallbackContent.posts;
    return data as Post[];
  } catch {
    return fallbackContent.posts;
  }
}

export async function getPost(slug: string): Promise<Post | null> {
  const all = await getPosts();
  return all.find((p) => p.slug === slug) ?? null;
}
