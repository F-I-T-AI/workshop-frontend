import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import type { ProjectMetadata, WorkshopType } from '../../types/project';
import AppShell from '../../components/layout/AppShell';
import Button from '../../components/ui/Button';
import Card, { CardBody } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import CreateProjectModal from './CreateProjectModal';
import { WORKFLOW_STEPS } from '../../types/project';

const stepBadgeVariant = (status: string): 'default' | 'success' | 'warning' | 'info' => {
  if (status === 'completed') return 'success';
  if (status === 'in_progress') return 'info';
  if (status === 'awaiting_input') return 'warning';
  return 'default';
};

const typeLabel: Record<WorkshopType, string> = {
  'co-design': 'Co-Design',
  academic: 'Academic',
  industry: 'Industry',
  hackathon: 'Hackathon',
  'focus-group': 'Focus Group',
};

const typeColor: Record<WorkshopType, string> = {
  'co-design': 'bg-violet-50 text-violet-700',
  academic: 'bg-blue-50 text-blue-700',
  industry: 'bg-emerald-50 text-emerald-700',
  hackathon: 'bg-amber-50 text-amber-700',
  'focus-group': 'bg-rose-50 text-rose-700',
};

export default function ProjectListPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);

  const { data: projects, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: api.getProjects,
  });

  const createMutation = useMutation({
    mutationFn: api.createProject,
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      navigate(`/project/${project.projectId}`);
    },
  });

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-display font-semibold text-surface-900 tracking-tight">Workshop Projects</h1>
          <p className="text-surface-500 mt-1 text-sm">Agentic AI for workshop data analysis — from upload to insight</p>
        </div>
        <Button size="lg" onClick={() => setShowCreate(true)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14M5 12h14"/></svg>
          New Workshop
        </Button>
      </div>

      {isLoading ? (
        <LoadingSpinner size="lg" className="mt-24" />
      ) : !projects || projects.length === 0 ? (
        <EmptyState
          title="No workshop projects yet"
          description="Create your first workshop project to start analyzing with AI-powered thematic analysis, quantitative insights, and design refinement."
          action={<Button onClick={() => setShowCreate(true)}>Create First Workshop</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {(projects ?? []).map((p: ProjectMetadata) => {
            const currentStep = WORKFLOW_STEPS[p.workflowStep - 1];
            const completedCount = Object.values(p.steps).filter((s) => s.status === 'completed').length;
            const ctx = p.workshopContext;
            return (
              <Card key={p.projectId} onClick={() => navigate(`/project/${p.projectId}`)}>
                <CardBody className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display font-semibold text-surface-900 text-base leading-snug">{p.name}</h3>
                    <Badge variant={stepBadgeVariant(p.steps[p.workflowStep]?.status ?? 'pending')}>
                      {currentStep?.label ?? `Step ${p.workflowStep}`}
                    </Badge>
                  </div>

                  {p.description && (
                    <p className="text-sm text-surface-500 line-clamp-2">{p.description}</p>
                  )}

                  {/* Workshop context tags */}
                  {ctx && (
                    <div className="flex flex-wrap gap-1.5">
                      {ctx.type && (
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${typeColor[ctx.type] ?? 'bg-surface-100 text-surface-600'}`}>
                          {typeLabel[ctx.type] ?? ctx.type}
                        </span>
                      )}
                      {ctx.startDate && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-surface-100 text-surface-600">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18"/></svg>
                          {new Date(ctx.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </span>
                      )}
                      {ctx.participantCount && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-surface-100 text-surface-600">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
                          {ctx.participantCount}
                        </span>
                      )}
                      {ctx.meetingPlatform && ctx.meetingPlatform !== 'none' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-surface-100 text-surface-600">
                          {ctx.meetingPlatform === 'zoom' ? 'Zoom' : ctx.meetingPlatform === 'teams' ? 'Teams' : 'Meet'}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Progress */}
                  <div className="pt-1">
                    <div className="flex items-center justify-between text-xs text-surface-400 mb-1.5">
                      <span>{completedCount} / 15 steps</span>
                      <span>{Math.round((completedCount / 15) * 100)}%</span>
                    </div>
                    <div className="w-full bg-surface-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${completedCount === 15 ? 'bg-emerald-500' : 'bg-primary-500'}`}
                        style={{ width: `${(completedCount / 15) * 100}%` }}
                      />
                    </div>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      <CreateProjectModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onSubmit={(data) => createMutation.mutate(data)}
        loading={createMutation.isPending}
      />
    </AppShell>
  );
}
