import { create } from 'zustand';
import type { ProjectMetadata } from '../types/project';

interface ProjectStore {
  projects: ProjectMetadata[];
  activeProjectId: string | null;
  activeProject: ProjectMetadata | null;
  sseConnected: boolean;
  sseMessages: string[];

  setProjects: (projects: ProjectMetadata[]) => void;
  setActiveProject: (project: ProjectMetadata | null) => void;
  updateProject: (project: ProjectMetadata) => void;
  setSseConnected: (v: boolean) => void;
  addSseMessage: (msg: string) => void;
  clearSseMessages: () => void;
}

export const useProjectStore = create<ProjectStore>((set) => ({
  projects: [],
  activeProjectId: null,
  activeProject: null,
  sseConnected: false,
  sseMessages: [],

  setProjects: (projects) => set({ projects }),
  setActiveProject: (project) =>
    set({ activeProject: project, activeProjectId: project?.projectId ?? null }),
  updateProject: (project) =>
    set((state) => {
      const projects = state.projects.map((p) => (p.projectId === project.projectId ? project : p));
      return {
        projects,
        activeProject: state.activeProjectId === project.projectId ? project : state.activeProject,
      };
    }),
  setSseConnected: (v) => set({ sseConnected: v }),
  addSseMessage: (msg) => set((s) => ({ sseMessages: [...s.sseMessages.slice(-99), msg] })),
  clearSseMessages: () => set({ sseMessages: [] }),
}));
