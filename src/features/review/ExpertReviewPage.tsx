import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import type { ReviewFeedback, ThemeEntry, GeneratedConcept, DesignIssue } from '../../types/project';
import Card, { CardBody } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Tabs from '../../components/ui/Tabs';

const REVIEW_TABS = [
  { id: 'themes', label: 'Themes' },
  { id: 'requirements', label: 'Requirements' },
  { id: 'prototypes', label: 'Prototypes' },
  { id: 'concepts', label: 'Concepts' },
];

const ACTION_LABELS: Record<string, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' | 'info' }> = {
  approve: { label: 'Approve', variant: 'success' },
  reject: { label: 'Reject', variant: 'danger' },
  suggest_edit: { label: 'Suggest Edit', variant: 'warning' },
};

interface DraftFeedback {
  itemType: ReviewFeedback['itemType'];
  itemId: string;
  action: ReviewFeedback['action'];
  comment: string;
  score?: number;
}

export default function ExpertReviewPage() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('themes');
  const [drafts, setDrafts] = useState<Record<string, DraftFeedback>>({});

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: () => api.getProject(id),
    refetchInterval: 2000,
  });

  const submitMutation = useMutation({
    mutationFn: (data: Omit<ReviewFeedback, 'id' | 'createdAt'>) => api.submitReview(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  const submitAllMutation = useMutation({
    mutationFn: () => api.submitAllReviews(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      navigate(`/project/${id}`);
    },
  });

  if (isLoading) return <LoadingSpinner size="lg" className="mt-24" />;

  const analysis = project?.analysis;
  const themes = analysis?.thematic?.themes ?? [];
  const mappings = analysis?.ehmiMapping?.mappings ?? [];
  const issues = project?.designIssues ?? [];
  const concepts = project?.generatedConcepts ?? [];
  const existingReviews = project?.analysis ? [] : []; // Reviews not stored in ProjectMetadata directly in current type

  const uniqueNeeds = [...new Map(mappings.map(m => [m.needId, m.needDescription])).entries()];

  const setDraft = (key: string, draft: DraftFeedback) => {
    setDrafts(prev => ({ ...prev, [key]: draft }));
  };

  const submitDraft = (key: string) => {
    const draft = drafts[key];
    if (!draft || !draft.comment.trim()) return;
    submitMutation.mutate(
      { itemType: draft.itemType, itemId: draft.itemId, action: draft.action, comment: draft.comment, score: draft.score },
      {
        onSuccess: () => {
          setDrafts(prev => {
            const next = { ...prev };
            delete next[key];
            return next;
          });
        },
      }
    );
  };

  const canSubmitAll = Object.keys(drafts).length > 0;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-display font-semibold text-surface-900">Expert Review</h2>
          <p className="text-sm text-surface-500 mt-0.5">
            Review AI-generated outputs and provide feedback for iteration
          </p>
        </div>
        {canSubmitAll && (
          <Button onClick={() => submitAllMutation.mutate()} disabled={submitAllMutation.isPending}>
            {submitAllMutation.isPending ? 'Submitting...' : 'Submit All Reviews'}
          </Button>
        )}
      </div>

      <Tabs tabs={REVIEW_TABS} activeTab={activeTab} onTabChange={setActiveTab} />

      {activeTab === 'themes' && (
        <div className="space-y-3">
          {themes.map((theme, i) => {
            const key = `theme-${i}`;
            const draft = drafts[key];
            return (
              <ReviewCard
                key={key}
                title={theme.theme}
                subtitle={`${theme.codeCount} codes · ${theme.subthemes.join(', ')}`}
                draft={draft}
                onDraftChange={(d) => setDraft(key, { ...d, itemType: 'theme', itemId: `theme-${i}` })}
                onSubmit={() => submitDraft(key)}
                submitting={submitMutation.isPending}
              />
            );
          })}
        </div>
      )}

      {activeTab === 'requirements' && (
        <div className="space-y-3">
          {uniqueNeeds.map(([needId, needDesc], i) => {
            const related = mappings.filter(m => m.needId === needId);
            const key = `req-${i}`;
            const draft = drafts[key];
            return (
              <ReviewCard
                key={key}
                title={needDesc}
                subtitle={`${related.length} solution mapping(s)`}
                detail={related.map(r => `• ${r.solutionDescription} (${(r.relevance * 100).toFixed(0)}%)`).join('\n')}
                draft={draft}
                onDraftChange={(d) => setDraft(key, { ...d, itemType: 'requirement', itemId: `req-${i}` })}
                onSubmit={() => submitDraft(key)}
                submitting={submitMutation.isPending}
              />
            );
          })}
        </div>
      )}

      {activeTab === 'prototypes' && (
        <div className="space-y-3">
          {issues.map((issue, i) => {
            const key = `proto-${i}`;
            const draft = drafts[key];
            return (
              <ReviewCard
                key={key}
                title={`Issue: ${issue.severity}`}
                subtitle={issue.description}
                detail={issue.suggestion ? `Suggestion: ${issue.suggestion}` : undefined}
                draft={draft}
                onDraftChange={(d) => setDraft(key, { ...d, itemType: 'prototype', itemId: `proto-${i}` })}
                onSubmit={() => submitDraft(key)}
                submitting={submitMutation.isPending}
              />
            );
          })}
        </div>
      )}

      {activeTab === 'concepts' && (
        <div className="space-y-3">
          {concepts.map((concept, i) => {
            const key = `concept-${i}`;
            const draft = drafts[key];
            return (
              <ReviewCard
                key={key}
                title={concept.title}
                subtitle={concept.description}
                detail={concept.tags?.join(' · ')}
                score={concept.score}
                showScore
                draft={draft}
                onDraftChange={(d) => setDraft(key, { ...d, itemType: 'concept', itemId: `concept-${i}` })}
                onSubmit={() => submitDraft(key)}
                submitting={submitMutation.isPending}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

interface ReviewCardProps {
  title: string;
  subtitle: string;
  detail?: string;
  score?: number;
  showScore?: boolean;
  draft?: DraftFeedback;
  onDraftChange: (draft: DraftFeedback) => void;
  onSubmit: () => void;
  submitting: boolean;
}

function ReviewCard({ title, subtitle, detail, score, showScore, draft, onDraftChange, onSubmit, submitting }: ReviewCardProps) {
  const [editing, setEditing] = useState(false);
  const [localAction, setLocalAction] = useState<ReviewFeedback['action']>('approve');
  const [localComment, setLocalComment] = useState('');
  const [localScore, setLocalScore] = useState<number | undefined>(undefined);

  if (draft && !editing) {
    const cfg = ACTION_LABELS[draft.action];
    return (
      <Card>
        <CardBody>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant={cfg?.variant ?? 'default'}>{cfg?.label ?? draft.action}</Badge>
            {draft.score !== undefined && <span className="text-xs text-surface-500">Score: {draft.score}/5</span>}
          </div>
          <p className="text-sm text-surface-700">{draft.comment}</p>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardBody>
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-surface-900">{title}</h4>
            <p className="text-xs text-surface-500 mt-0.5 line-clamp-2">{subtitle}</p>
            {detail && <p className="text-xs text-surface-400 mt-1 whitespace-pre-line">{detail}</p>}
          </div>
          {showScore && score !== undefined && (
            <span className="text-sm font-medium text-primary-600 shrink-0">{(score * 20).toFixed(0)}%</span>
          )}
        </div>

        {!editing ? (
          <Button variant="ghost" size="sm" className="mt-3" onClick={() => setEditing(true)}>
            Add Feedback
          </Button>
        ) : (
          <div className="mt-3 space-y-3 pt-3 border-t border-surface-100">
            <div className="flex gap-2">
              {(['approve', 'reject', 'suggest_edit'] as const).map(a => {
                const cfg = ACTION_LABELS[a];
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setLocalAction(a)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                      localAction === a
                        ? `border-${cfg.variant === 'success' ? 'emerald' : cfg.variant === 'danger' ? 'red' : cfg.variant === 'warning' ? 'amber' : 'primary'}-500 bg-${cfg.variant === 'success' ? 'emerald' : cfg.variant === 'danger' ? 'red' : cfg.variant === 'warning' ? 'amber' : 'primary'}-50 text-${cfg.variant === 'success' ? 'emerald' : cfg.variant === 'danger' ? 'red' : cfg.variant === 'warning' ? 'amber' : 'primary'}-700`
                        : 'border-surface-200 text-surface-600 hover:border-surface-300'
                    }`}
                  >
                    {cfg.label}
                  </button>
                );
              })}
            </div>

            <textarea
              value={localComment}
              onChange={e => setLocalComment(e.target.value)}
              placeholder="Your feedback..."
              className="w-full px-3 py-2 rounded-lg border border-surface-300 bg-white text-sm text-surface-900 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none h-20"
            />

            {showScore && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-surface-500">Score:</span>
                {[1, 2, 3, 4, 5].map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setLocalScore(s)}
                    className={`w-7 h-7 rounded-full text-xs font-medium transition-all cursor-pointer ${
                      localScore === s
                        ? 'bg-primary-600 text-white'
                        : 'bg-surface-100 text-surface-500 hover:bg-surface-200'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <Button
                size="sm"
                disabled={!localComment.trim() || submitting}
                onClick={() => {
                  onDraftChange({
                    itemType: 'theme',
                    itemId: '',
                    action: localAction,
                    comment: localComment,
                    score: localScore,
                  });
                  onSubmit();
                  setEditing(false);
                  setLocalComment('');
                  setLocalScore(undefined);
                }}
              >
                {submitting ? 'Saving...' : 'Submit Feedback'}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
