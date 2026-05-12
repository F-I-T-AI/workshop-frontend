import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import Card, { CardBody } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Tabs from '../../components/ui/Tabs';
import ThematicAnalysisTab from './ThematicAnalysisTab';
import QuantitativeAnalysisTab from './QuantitativeAnalysisTab';
import EmotionDetectionTab from './EmotionDetectionTab';
import SolutionMappingTab from './SolutionMappingTab';

const TABS = [
  { id: 'thematic', label: 'Thematic Analysis' },
  { id: 'quantitative', label: 'Quantitative' },
  { id: 'emotion', label: 'Emotion Detection' },
  { id: 'mapping', label: 'Solution Mapping' },
];

export default function AnalysisDashboardPage() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('thematic');

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: () => api.getProject(id),
    refetchInterval: 2000,
  });

  const analyzeMutation = useMutation({
    mutationFn: () => api.startAnalysis(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  if (isLoading) return <LoadingSpinner size="lg" className="mt-24" />;

  const hasAnalysis = !!project?.analysis;
  const isAnalyzing = project?.steps[7]?.status === 'in_progress' && !hasAnalysis;
  const canContinue = project?.steps[9]?.status === 'awaiting_input';

  // Empty state — no analysis yet
  if (!hasAnalysis && !isAnalyzing) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-display font-semibold text-surface-900">Data Analysis</h2>
          <p className="text-sm text-surface-500 mt-0.5">
            AI will analyze uploaded materials across thematic, quantitative, emotion, and solution-mapping dimensions.
          </p>
        </div>

        <Card>
          <CardBody className="py-12">
            <div className="flex flex-col items-center text-center max-w-md mx-auto">
              <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mb-4">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#4263eb" strokeWidth="1.5" strokeLinecap="round">
                  <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <h3 className="text-base font-medium text-surface-800">Ready to Analyze</h3>
              <p className="text-sm text-surface-500 mt-1">
                {project?.uploads?.length ?? 0} files uploaded. The AI agent will decode user needs, categorize themes, extract emotions from transcripts, and map solutions.
              </p>
              <Button size="lg" className="mt-4" onClick={() => analyzeMutation.mutate()} disabled={analyzeMutation.isPending}>
                {analyzeMutation.isPending ? 'Starting Analysis...' : 'Start AI Analysis'}
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  // Analyzing state
  if (isAnalyzing) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-display font-semibold text-surface-900">Data Analysis</h2>
          <p className="text-sm text-surface-500 mt-0.5">AI agent is processing your workshop data...</p>
        </div>
        <Card>
          <CardBody className="py-12 flex flex-col items-center text-center">
            <LoadingSpinner size="lg" />
            <h3 className="text-base font-medium text-surface-800 mt-4">Analyzing Workshop Data</h3>
            <p className="text-sm text-surface-500 mt-1">Thematic coding → Quantitative statistics → Emotion detection → Solution mapping</p>
          </CardBody>
        </Card>
      </div>
    );
  }

  // Results view
  const analysis = project?.analysis;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-display font-semibold text-surface-900">Analysis Results</h2>
          <p className="text-sm text-surface-500 mt-0.5">AI-generated insights from your workshop materials</p>
        </div>
        {canContinue && (
          <Button variant="secondary" size="sm" onClick={() => navigate(`/project/${id}/insights`)}>
            Continue to Design Insights →
          </Button>
        )}
      </div>

      <Tabs tabs={TABS} activeTab={activeTab} onTabChange={setActiveTab} />

      {activeTab === 'thematic' && <ThematicAnalysisTab analysis={analysis?.thematic} />}
      {activeTab === 'quantitative' && <QuantitativeAnalysisTab analysis={analysis?.quantitative} />}
      {activeTab === 'emotion' && <EmotionDetectionTab analysis={analysis?.emotion} />}
      {activeTab === 'mapping' && <SolutionMappingTab analysis={analysis?.ehmiMapping} />}
    </div>
  );
}
