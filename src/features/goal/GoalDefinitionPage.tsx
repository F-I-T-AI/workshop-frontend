import { useState, FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import type { GeneratedMaterial } from '../../types/project';
import Card, { CardBody } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Tabs, { TabPanel } from '../../components/ui/Tabs';

const SCOPE_OPTIONS = [
  { value: 'full', label: 'Full Workshop Analysis', desc: 'All steps: thematic, quantitative, emotion, mapping, insights, refinement' },
  { value: 'thematic_only', label: 'Thematic Analysis Only', desc: 'Focus on needs decoding, coding, and theme extraction' },
  { value: 'quantitative_only', label: 'Quantitative Analysis Only', desc: 'Focus on questionnaire data and statistical analysis' },
  { value: 'prototype_refinement', label: 'Prototype Refinement Only', desc: 'Focus on prototype evaluation and AI-generated concepts' },
];

const materialTypeConfig: Record<GeneratedMaterial['type'], { label: string; icon: string }> = {
  checklist: { label: 'Material Checklist', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4' },
  report_structure: { label: 'Report Structure', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
  ppt_outline: { label: 'PPT Outline', icon: 'M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z' },
  facilitation_script: { label: 'Facilitation Script', icon: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z' },
};

export default function GoalDefinitionPage() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [goal, setGoal] = useState('');
  const [scope, setScope] = useState('full');
  const [activeTab, setActiveTab] = useState<string>('checklist');

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: () => api.getProject(id),
    refetchInterval: 2000,
  });

  const goalMutation = useMutation({
    mutationFn: () => api.updateGoal(id, goal, scope),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  const generateMutation = useMutation({
    mutationFn: () => api.generateMaterials(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  const hasGoal = !!project?.goal;
  const hasGenerated = (project?.generatedMaterials?.length ?? 0) > 0;
  const isGenerating = project?.steps[6]?.status === 'in_progress' && !hasGenerated;

  const handleSubmitGoal = (e: FormEvent) => {
    e.preventDefault();
    if (!goal.trim()) return;
    goalMutation.mutate();
  };

  const handleGenerate = () => {
    generateMutation.mutate();
  };

  if (isLoading) return <LoadingSpinner size="lg" className="mt-24" />;

  const materials = project?.generatedMaterials ?? [];

  return (
    <div className="space-y-6">
      {/* Goal Form */}
      {!hasGoal && (
        <Card>
          <CardBody>
            <h2 className="text-xl font-display font-semibold text-surface-900 mb-1">Define Workshop Goal</h2>
            <p className="text-sm text-surface-500 mb-5">What should the AI agent focus on? This shapes the entire analysis pipeline.</p>

            <form onSubmit={handleSubmitGoal} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1.5">Workshop Goal <span className="text-red-400">*</span></label>
                <textarea
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="e.g., Identify key communication needs of pedestrians, cyclists, and drivers when interacting with L3-L5 autonomous vehicles, and co-design eHMI solutions that address multi-road-user scenarios in mixed traffic environments."
                  className="w-full px-3 py-2 rounded-lg border border-surface-300 bg-white text-sm text-surface-900 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none h-28"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 mb-2">Analysis Scope</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SCOPE_OPTIONS.map((s) => (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => setScope(s.value)}
                      className={`text-left p-3 rounded-lg border transition-all cursor-pointer ${
                        scope === s.value
                          ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-200'
                          : 'border-surface-200 hover:border-surface-300'
                      }`}
                    >
                      <p className={`text-sm font-medium ${scope === s.value ? 'text-primary-700' : 'text-surface-800'}`}>{s.label}</p>
                      <p className="text-xs text-surface-500 mt-0.5">{s.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <Button size="lg" type="submit" disabled={!goal.trim() || goalMutation.isPending}>
                  {goalMutation.isPending ? 'Saving...' : 'Set Goal & Continue'}
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      {/* Goal confirmed + context summary */}
      {hasGoal && (
        <>
          <Card>
            <CardBody>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg>
                    <h3 className="font-display font-semibold text-surface-900">Workshop Goal Defined</h3>
                  </div>
                  <p className="text-sm text-surface-700 mt-1">{project.goal}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="info">{SCOPE_OPTIONS.find(s => s.value === (project.analysisScope ?? 'full'))?.label ?? project.analysisScope}</Badge>
                    {project.workshopContext?.type && (
                      <Badge>{project.workshopContext.type.replace('-', ' ')}</Badge>
                    )}
                  </div>
                </div>
                {!hasGenerated && !isGenerating && (
                  <Button onClick={handleGenerate} disabled={generateMutation.isPending}>
                    {generateMutation.isPending ? 'Generating...' : 'Generate Materials'}
                  </Button>
                )}
              </div>
            </CardBody>
          </Card>

          {/* Generating state */}
          {isGenerating && (
            <Card>
              <CardBody className="flex items-center gap-4">
                <LoadingSpinner size="md" />
                <div>
                  <p className="text-sm font-medium text-surface-800">AI is generating workshop materials...</p>
                  <p className="text-xs text-surface-500 mt-0.5">Creating checklist, report structure, PPT outline, and facilitation script</p>
                </div>
              </CardBody>
            </Card>
          )}

          {/* Generated materials */}
          {hasGenerated && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-display font-semibold text-surface-900">AI-Generated Workshop Materials</h2>
                <Button variant="secondary" size="sm" onClick={() => navigate(`/project/${id}/analyze`)}>
                  Continue to Analysis →
                </Button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {materials.map((m) => {
                  const cfg = materialTypeConfig[m.type];
                  const isActive = activeTab === m.type;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setActiveTab(m.type)}
                      className={`text-left p-3 rounded-lg border transition-all cursor-pointer ${
                        isActive ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-200' : 'border-surface-200 hover:border-surface-300'
                      }`}
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={`mb-2 ${isActive ? 'text-primary-600' : 'text-surface-400'}`}>
                        <path d={cfg.icon} />
                      </svg>
                      <p className={`text-sm font-medium ${isActive ? 'text-primary-700' : 'text-surface-800'}`}>{cfg.label}</p>
                    </button>
                  );
                })}
              </div>

              <Card>
                <CardBody>
                  {materials.filter((m) => m.type === activeTab).map((m) => (
                    <div key={m.id}>
                      <h3 className="font-display font-semibold text-surface-900 mb-3">{m.title}</h3>
                      <div className="bg-surface-50 rounded-lg p-4 border border-surface-200 font-mono text-xs text-surface-700 whitespace-pre-wrap leading-relaxed max-h-96 overflow-y-auto">
                        {m.content}
                      </div>
                    </div>
                  ))}
                </CardBody>
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}
