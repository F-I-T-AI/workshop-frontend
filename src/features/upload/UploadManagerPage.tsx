import { useState, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import type { UploadItem } from '../../types/project';
import Card, { CardBody } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import ProgressBar from '../../components/ui/ProgressBar';

const MATERIAL_CATEGORIES: { type: UploadItem['type']; label: string; desc: string; accept: string; icon: string }[] = [
  { type: 'road_user_needs', label: 'Road User Needs', desc: 'Pedestrian, cyclist, driver needs data', accept: '.csv,.xlsx,.pdf,.docx', icon: 'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 7a4 4 0 100-8 4 4 0 000 8z' },
  { type: 'solution_sheets', label: 'eHMI Solution Sheets', desc: 'Design proposals, concept sheets', accept: '.pdf,.docx,.pptx', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
  { type: 'prototype_images', label: 'Prototypes & 3D Models', desc: 'UI mockups, renders, CAD files', accept: '.png,.jpg,.jpeg,.svg,.obj,.stl,.glb', icon: 'M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z' },
  { type: 'brainstorm_notes', label: 'Brainstorm Notes', desc: 'Session notes, sticky notes, mind maps', accept: '.pdf,.docx,.txt,.md', icon: 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z' },
  { type: 'discussion_recordings', label: 'Discussion Recordings', desc: 'Audio/video recordings of sessions', accept: '.mp3,.wav,.mp4,.m4a,.webm', icon: 'M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z' },
  { type: 'role_play_scripts', label: 'Role-Play Scripts', desc: 'Scenario scripts, interaction flows', accept: '.pdf,.docx,.txt,.md', icon: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z' },
  { type: 'questionnaire', label: 'Questionnaire Results', desc: 'Survey responses, Likert scale data', accept: '.csv,.xlsx,.xls', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' },
];

const statusConfig: Record<string, { label: string; variant: 'default' | 'success' | 'warning' | 'info' }> = {
  pending: { label: 'Queued', variant: 'default' },
  processing: { label: 'Processing', variant: 'info' },
  completed: { label: 'Done', variant: 'success' },
  error: { label: 'Error', variant: 'warning' },
};

export default function UploadManagerPage() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeType, setActiveType] = useState<UploadItem['type']>('road_user_needs');

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: () => api.getProject(id),
    refetchInterval: 2000,
  });

  const uploadMutation = useMutation({
    mutationFn: (data: { type: UploadItem['type']; files: string[] }) => api.uploadFiles(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  const preprocessMutation = useMutation({
    mutationFn: () => api.startPreprocessing(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  const handleDrop = useCallback((files: File[]) => {
    const filenames = files.map((f) => f.name);
    uploadMutation.mutate({ type: activeType, files: filenames });
  }, [activeType, uploadMutation]);

  const uploads = project?.uploads ?? [];
  const pendingCount = uploads.filter((u) => u.status === 'pending').length;
  const completedCount = uploads.filter((u) => u.status === 'completed').length;
  const processingCount = uploads.filter((u) => u.status === 'processing').length;
  const canPreprocess = pendingCount > 0 && processingCount === 0;

  const groupedUploads = useMemo(() => {
    const groups: Record<string, UploadItem[]> = {};
    for (const u of uploads) {
      (groups[u.type] ??= []).push(u);
    }
    return groups;
  }, [uploads]);

  if (isLoading) return <LoadingSpinner size="lg" className="mt-24" />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-display font-semibold text-surface-900">Upload Workshop Materials</h2>
          <p className="text-sm text-surface-500 mt-0.5">
            {uploads.length === 0
              ? 'Start by selecting a material category and uploading your files'
              : `${completedCount} of ${uploads.length} files processed`}
          </p>
        </div>
        {uploads.length > 0 && (
          <div className="flex items-center gap-3">
            <span className="text-sm text-surface-500">{uploads.length} files uploaded</span>
            {canPreprocess && (
              <Button onClick={() => preprocessMutation.mutate()} disabled={preprocessMutation.isPending}>
                {preprocessMutation.isPending ? 'Starting...' : 'Start Preprocessing'}
              </Button>
            )}
            {processingCount > 0 && (
              <Button variant="secondary" disabled>
                <LoadingSpinner size="sm" className="mr-1" /> Processing...
              </Button>
            )}
            {completedCount === uploads.length && uploads.length > 0 && (
              <Button onClick={() => navigate(`/project/${id}/define-goal`)}>
                Continue to Define Goal
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Progress bar when processing */}
      {(processingCount > 0 || (completedCount > 0 && completedCount < uploads.length)) && (
        <Card>
          <CardBody>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-surface-700">Preprocessing Progress</span>
              <span className="text-sm text-surface-500">{Math.round((completedCount / uploads.length) * 100)}%</span>
            </div>
            <ProgressBar value={completedCount} max={uploads.length} size="md" />
            <div className="flex gap-4 mt-2 text-xs text-surface-500">
              <span className="text-emerald-600">{completedCount} completed</span>
              {processingCount > 0 && <span className="text-primary-600">{processingCount} processing</span>}
              {pendingCount > 0 && <span>{pendingCount} queued</span>}
            </div>
          </CardBody>
        </Card>
      )}

      {/* Material category selector + Dropzone */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <h3 className="text-sm font-medium text-surface-700 mb-3">Material Category</h3>
          <div className="space-y-1.5">
            {MATERIAL_CATEGORIES.map((cat) => {
              const count = (groupedUploads[cat.type] ?? []).length;
              const isActive = activeType === cat.type;
              return (
                <button
                  key={cat.type}
                  onClick={() => setActiveType(cat.type)}
                  className={`w-full text-left p-3 rounded-lg border transition-all cursor-pointer flex items-start gap-3 ${
                    isActive
                      ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-200'
                      : 'border-surface-200 hover:border-surface-300 bg-white'
                  }`}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 mt-0.5 ${isActive ? 'text-primary-600' : 'text-surface-400'}`}>
                    <path d={cat.icon} />
                  </svg>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className={`text-sm font-medium ${isActive ? 'text-primary-700' : 'text-surface-800'}`}>{cat.label}</p>
                      {count > 0 && (
                        <span className={`text-xs px-1.5 py-0.5 rounded-full ${isActive ? 'bg-primary-100 text-primary-700' : 'bg-surface-100 text-surface-500'}`}>{count}</span>
                      )}
                    </div>
                    <p className="text-xs text-surface-500 mt-0.5">{cat.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-4">
          {/* Dropzone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const files = Array.from(e.dataTransfer.files);
              if (files.length > 0) handleDrop(files);
            }}
            className={`border-2 border-dashed rounded-xl p-10 text-center transition-all cursor-pointer ${
              uploadMutation.isPending ? 'border-surface-200 bg-surface-50 opacity-60 pointer-events-none' : 'border-surface-300 hover:border-primary-400 hover:bg-primary-50/30 bg-surface-50'
            }`}
            onClick={() => {
              const input = document.createElement('input');
              input.type = 'file';
              input.multiple = true;
              const cat = MATERIAL_CATEGORIES.find((c) => c.type === activeType);
              if (cat) input.accept = cat.accept;
              input.onchange = () => {
                const files = Array.from(input.files ?? []);
                if (files.length > 0) handleDrop(files);
              };
              input.click();
            }}
          >
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto text-surface-300 mb-3">
              <path d="M12 16V4m0 0L8 8m4-4l4 4M4 20h16" />
            </svg>
            <p className="text-sm font-medium text-surface-600">
              Drop files here or click to browse
            </p>
            <p className="text-xs text-surface-400 mt-1">
              Uploading as: <span className="font-medium text-surface-600">{MATERIAL_CATEGORIES.find((c) => c.type === activeType)?.label}</span>
            </p>
            {uploadMutation.isPending && (
              <div className="mt-3"><LoadingSpinner size="sm" /></div>
            )}
          </div>

          {/* Uploaded files for active category */}
          {(groupedUploads[activeType] ?? []).length > 0 && (
            <Card>
              <CardBody>
                <h3 className="text-sm font-medium text-surface-700 mb-3">
                  {MATERIAL_CATEGORIES.find((c) => c.type === activeType)?.label} — {(groupedUploads[activeType] ?? []).length} file(s)
                </h3>
                <div className="divide-y divide-surface-100">
                  {(groupedUploads[activeType] ?? []).map((u) => (
                    <div key={u.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        u.status === 'completed' ? 'bg-emerald-50' :
                        u.status === 'processing' ? 'bg-primary-50' :
                        u.status === 'error' ? 'bg-red-50' : 'bg-surface-100'
                      }`}>
                        {u.status === 'processing' ? (
                          <LoadingSpinner size="sm" />
                        ) : u.status === 'completed' ? (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg>
                        ) : (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-surface-400"><path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-surface-800 truncate">{u.filename}</p>
                        {u.result && <p className="text-xs text-surface-400">{u.result}</p>}
                      </div>
                      <Badge variant={statusConfig[u.status]?.variant ?? 'default'}>
                        {statusConfig[u.status]?.label ?? u.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>
          )}

          {/* All uploads summary */}
          {uploads.length > 0 && Object.keys(groupedUploads).length > 1 && (
            <Card>
              <CardBody>
                <h3 className="text-sm font-medium text-surface-700 mb-3">All Materials</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {MATERIAL_CATEGORIES.filter((c) => (groupedUploads[c.type] ?? []).length > 0).map((cat) => {
                    const items = groupedUploads[cat.type] ?? [];
                    const done = items.filter((u) => u.status === 'completed').length;
                    return (
                      <button
                        key={cat.type}
                        onClick={() => setActiveType(cat.type)}
                        className="text-left p-2.5 rounded-lg border border-surface-200 hover:border-surface-300 transition-colors cursor-pointer"
                      >
                        <p className="text-sm font-medium text-surface-800">{cat.label}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="flex-1 bg-surface-100 rounded-full h-1 overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${(done / items.length) * 100}%` }} />
                          </div>
                          <span className="text-xs text-surface-500">{done}/{items.length}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </CardBody>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
