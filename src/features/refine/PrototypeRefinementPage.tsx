import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import type { DesignIssue, GeneratedConcept } from '../../types/project';
import Card, { CardBody } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const SEVERITY_CONFIG: Record<string, { label: string; color: string; badge: 'danger' | 'warning' | 'default' }> = {
  critical: { label: 'Critical', color: 'border-l-red-500 bg-red-50', badge: 'danger' },
  major: { label: 'Major', color: 'border-l-amber-500 bg-amber-50', badge: 'warning' },
  minor: { label: 'Minor', color: 'border-l-surface-400 bg-surface-50', badge: 'default' },
};

export default function PrototypeRefinementPage() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [expandedIssue, setExpandedIssue] = useState<string | null>(null);

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: () => api.getProject(id),
    refetchInterval: 2000,
  });

  const refineMutation = useMutation({
    mutationFn: () => api.generateRefinement(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  if (isLoading) return <LoadingSpinner size="lg" className="mt-24" />;

  const hasRefinement = (project?.designIssues?.length ?? 0) > 0;
  const isRefining = project?.steps[10]?.status === 'in_progress' && !hasRefinement;
  const canContinue = project?.steps[11]?.status === 'awaiting_input' && hasRefinement;

  if (!hasRefinement && !isRefining) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-display font-semibold text-surface-900">Prototype Refinement</h2>
          <p className="text-sm text-surface-500 mt-0.5">AI will identify design issues and generate improved concept proposals.</p>
        </div>
        <Card>
          <CardBody className="py-12 flex flex-col items-center text-center max-w-md mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mb-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#4263eb" strokeWidth="1.5">
                <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </div>
            <h3 className="text-base font-medium text-surface-800">Refine Prototypes</h3>
            <p className="text-sm text-surface-500 mt-1">The AI agent will analyze design issues and generate improved concept designs.</p>
            <Button size="lg" className="mt-4" onClick={() => refineMutation.mutate()} disabled={refineMutation.isPending}>
              {refineMutation.isPending ? 'Analyzing...' : 'Start Refinement'}
            </Button>
          </CardBody>
        </Card>
      </div>
    );
  }

  if (isRefining) {
    return (
      <div className="space-y-6">
        <h2 className="text-xl font-display font-semibold text-surface-900">Prototype Refinement</h2>
        <Card>
          <CardBody className="py-12 flex flex-col items-center text-center">
            <LoadingSpinner size="lg" />
            <h3 className="text-base font-medium text-surface-800 mt-4">Analyzing Design Issues</h3>
            <p className="text-sm text-surface-500 mt-1">Identifying problems and generating improved concepts...</p>
          </CardBody>
        </Card>
      </div>
    );
  }

  const issues = project?.designIssues ?? [];
  const concepts = project?.generatedConcepts ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-display font-semibold text-surface-900">Prototype Refinement</h2>
          <p className="text-sm text-surface-500 mt-0.5">AI-identified issues and generated concept improvements</p>
        </div>
        {canContinue && (
          <Button variant="secondary" size="sm" onClick={() => navigate(`/project/${id}/review`)}>
            Continue to Review →
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardBody>
            <h3 className="font-display font-semibold text-surface-900 mb-3">Design Issues ({issues.length})</h3>
            <div className="space-y-2">
              {issues.map((issue) => (
                <IssueItem key={issue.id} issue={issue} expanded={expandedIssue === issue.id} onToggle={() => setExpandedIssue(expandedIssue === issue.id ? null : issue.id)} />
              ))}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h3 className="font-display font-semibold text-surface-900 mb-3">AI-Generated Concepts ({concepts.length})</h3>
            <div className="space-y-3">
              {concepts.map((concept) => (
                <ConceptCard key={concept.id} concept={concept} />
              ))}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function IssueItem({ issue, expanded, onToggle }: { issue: DesignIssue; expanded: boolean; onToggle: () => void }) {
  const cfg = SEVERITY_CONFIG[issue.severity] ?? SEVERITY_CONFIG.minor;
  return (
    <div className={`border-l-4 rounded-r-lg p-3 cursor-pointer transition-all ${cfg.color}`} onClick={onToggle}>
      <div className="flex items-center gap-2">
        <Badge variant={cfg.badge}>{cfg.label}</Badge>
        <span className="text-sm text-surface-700 flex-1">{issue.description}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`text-surface-400 transition-transform ${expanded ? 'rotate-180' : ''}`}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </div>
      {expanded && (
        <div className="mt-2 pt-2 border-t border-surface-200/60 space-y-1.5">
          {issue.affectedUsers && issue.affectedUsers.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-xs text-surface-400">Affected:</span>
              {issue.affectedUsers.map(u => <span key={u} className="text-xs px-1.5 py-0.5 rounded bg-white border border-surface-200 text-surface-600">{u}</span>)}
            </div>
          )}
          {issue.suggestion && (
            <div className="flex items-start gap-1.5">
              <span className="text-xs text-surface-400 shrink-0">Suggestion:</span>
              <span className="text-xs text-surface-600">{issue.suggestion}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ConceptCard({ concept }: { concept: GeneratedConcept }) {
  return (
    <div className="p-3 rounded-lg border border-surface-200 hover:border-primary-300 transition-colors bg-white">
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-sm font-semibold text-surface-900">{concept.title}</h4>
        {concept.score && <span className="text-xs font-medium text-primary-600">{(concept.score * 20).toFixed(0)}%</span>}
      </div>
      <p className="text-xs text-surface-600 mt-1 leading-relaxed">{concept.description}</p>
      {concept.tags && concept.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {concept.tags.map(t => <span key={t} className="text-xs px-1.5 py-0.5 rounded bg-primary-50 text-primary-700">{t}</span>)}
        </div>
      )}
      {concept.prompt && (
        <div className="mt-2 pt-2 border-t border-surface-100">
          <p className="text-xs text-surface-400 italic">"{concept.prompt.slice(0, 120)}..."</p>
        </div>
      )}
    </div>
  );
}
