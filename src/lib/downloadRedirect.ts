import downloadsData from '../data/downloads.json';
import type { DownloadProject } from "@/types";
import { findFdroidAppBySource, REPO_URL } from "./fdroid";


export function getDownloadUrl(projectTitle: string): string | null {
  const normalizedTitle = projectTitle.toLowerCase().replace(/[^a-z0-9-]/g, '-');
  
  const project = downloadsData.projects.find(
    (p: DownloadProject) => p.title.toLowerCase() === normalizedTitle
  );
  
  if (!project) return null;

  const source = project.download_url.replace(/\/releases\/latest$/, "");
  const apkUrl = findFdroidAppBySource(source)?.latest?.apkUrl;
  return apkUrl ? new URL(apkUrl, REPO_URL).href : project.download_url;
}

export function getAllDownloadProjects(): DownloadProject[] {
  return downloadsData.projects;
}
