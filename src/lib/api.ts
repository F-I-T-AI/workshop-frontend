const BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message ?? 'Request failed');
  }
  return res.json();
}

type UploadItem = import('../types/project').UploadItem;

export const api = {
  getProjects: () => request<import('../types/project').ProjectMetadata[]>('/projects'),

  getProject: (id: string) => request<import('../types/project').ProjectMetadata>(`/projects/${id}`),

  createProject: (data: { name: string; description?: string; workshopContext?: import('../types/project').WorkshopContext }) =>
    request<import('../types/project').ProjectMetadata>('/projects', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateGoal: (projectId: string, goal: string, analysisScope?: string) =>
    request<import('../types/project').ProjectMetadata>(`/projects/${projectId}/goal`, {
      method: 'POST',
      body: JSON.stringify({ goal, analysisScope }),
    }),

  uploadFiles: (projectId: string, data: { type: UploadItem['type']; files: string[] }) =>
    request<UploadItem[]>(`/projects/${projectId}/uploads`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getUploads: (projectId: string) =>
    request<UploadItem[]>(`/projects/${projectId}/uploads`),

  startPreprocessing: (projectId: string) =>
    request<import('../types/project').ProjectMetadata>(`/projects/${projectId}/preprocess`, {
      method: 'POST',
    }),

  generateMaterials: (projectId: string) =>
    request<import('../types/project').GeneratedMaterial[]>(`/projects/${projectId}/generate`, {
      method: 'POST',
    }),

  startAnalysis: (projectId: string) =>
    request<import('../types/project').ProjectMetadata>(`/projects/${projectId}/analyze`, {
      method: 'POST',
    }),

  generateInsights: (projectId: string) =>
    request<import('../types/project').ProjectMetadata>(`/projects/${projectId}/insights`, {
      method: 'POST',
    }),

  generateRefinement: (projectId: string) =>
    request<import('../types/project').ProjectMetadata>(`/projects/${projectId}/refine`, {
      method: 'POST',
    }),

  getAnalysis: (projectId: string) =>
    request<import('../types/project').AnalysisResults>(`/projects/${projectId}/analysis`),

  getReviews: (projectId: string) =>
    request<import('../types/project').ReviewFeedback[]>(`/projects/${projectId}/reviews`),

  submitReview: (projectId: string, feedback: Omit<import('../types/project').ReviewFeedback, 'id' | 'createdAt'>) =>
    request<import('../types/project').ReviewFeedback>(`/projects/${projectId}/reviews`, {
      method: 'POST',
      body: JSON.stringify(feedback),
    }),

  submitAllReviews: (projectId: string) =>
    request<{ ok: boolean }>(`/projects/${projectId}/reviews/submit`, { method: 'POST' }),

  triggerNextStep: (projectId: string) =>
    request<import('../types/project').ProjectMetadata>(`/projects/${projectId}/advance`, { method: 'POST' }),

  getExports: (projectId: string) =>
    request<import('../types/project').ExportRecord[]>(`/projects/${projectId}/exports`),

  requestExport: (projectId: string, format: string) =>
    request<import('../types/project').ExportRecord>(`/projects/${projectId}/exports`, {
      method: 'POST',
      body: JSON.stringify({ format }),
    }),

  createMeeting: (projectId: string, data: { platform: string; url: string; title: string }) =>
    request<import('../types/project').MeetingSession>(`/projects/${projectId}/meetings`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
