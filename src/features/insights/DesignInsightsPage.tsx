import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import type { DesignInsight } from '../../types/project';
import Card, { CardBody } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell,
} from 'recharts';

const SEVERITY_COLORS = { critical: '#ef4444', major: '#f59e0b', minor: '#6b7280' };
const HEAT_COLORS = ['#f0f4ff', '#bac8ff', '#748ffc', '#4263eb', '#364fc7'];

function HeatMapCard({ data }: { data: { rows: string[]; cols: string[]; values: number[][] } }) {
  const maxVal = Math.max(...data.values.flat());
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr>
            <th className="p-2"></th>
            {data.cols.map((c) => (
              <th key={c} className="p-2 text-surface-500 font-medium text-center min-w-[80px]">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row, ri) => (
            <tr key={row}>
              <td className="p-2 font-medium text-surface-700">{row}</td>
              {data.values[ri]?.map((val, ci) => {
                const intensity = val / maxVal;
                const colorIdx = Math.min(4, Math.floor(intensity * 5));
                const textColor = intensity > 0.6 ? 'text-white' : 'text-surface-800';
                return (
                  <td key={ci} className="p-1">
                    <div className={`rounded-md py-2 text-center font-semibold ${textColor}`} style={{ background: HEAT_COLORS[colorIdx] }}>
                      {(val * 100).toFixed(0)}%
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StackedChartCard({ data }: { data: { categories: string[]; groups: Record<string, number[]> } }) {
  const chartData = data.categories.map((cat, i) => {
    const entry: Record<string, number | string> = { name: cat };
    Object.entries(data.groups).forEach(([group, values]) => {
      entry[group] = values[i] ?? 0;
    });
    return entry;
  });
  const groupNames = Object.keys(data.groups);
  const colors = ['#4263eb', '#10b981', '#f59e0b', '#ec4899'];

  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e9ecef" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {groupNames.map((name, i) => (
            <Bar key={name} dataKey={name} stackId="a" fill={colors[i % colors.length]} radius={i === groupNames.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function MatrixCard({ data }: { data: { needs: string[]; pedestrian: string[]; cyclist: string[]; driver: string[]; elderly: string[] } }) {
  const priorityColor: Record<string, string> = {
    Must: 'bg-red-50 text-red-700 border-red-200',
    Should: 'bg-amber-50 text-amber-700 border-amber-200',
    Could: 'bg-surface-50 text-surface-600 border-surface-200',
  };
  const cols = [
    { key: 'pedestrian', label: 'Pedestrians' },
    { key: 'cyclist', label: 'Cyclists' },
    { key: 'driver', label: 'Drivers' },
    { key: 'elderly', label: 'Elderly' },
  ] as const;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-surface-200">
            <th className="text-left py-2 px-3 font-medium text-surface-500">Requirement</th>
            {cols.map((c) => (
              <th key={c.key} className="text-center py-2 px-2 font-medium text-surface-500">{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-surface-100">
          {data.needs.map((need, i) => (
            <tr key={i} className="hover:bg-surface-50">
              <td className="py-2.5 px-3 text-surface-700">{need}</td>
              {cols.map((c) => {
                const val = (data as Record<string, string[]>)[c.key][i];
                return (
                  <td key={c.key} className="py-2.5 px-2 text-center">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium border ${priorityColor[val] ?? 'bg-surface-50 text-surface-500'}`}>{val}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GuidelineCard({ data }: { data: { principles: string[] } }) {
  return (
    <div className="space-y-3">
      {data.principles.map((p, i) => (
        <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-primary-50 border border-primary-100">
          <div className="w-6 h-6 rounded-full bg-primary-600 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">{i + 1}</div>
          <p className="text-sm text-surface-700 leading-relaxed">{p}</p>
        </div>
      ))}
    </div>
  );
}

export default function DesignInsightsPage() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: () => api.getProject(id),
    refetchInterval: 2000,
  });

  const insightsMutation = useMutation({
    mutationFn: () => api.generateInsights(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', id] }),
  });

  if (isLoading) return <LoadingSpinner size="lg" className="mt-24" />;

  const hasInsights = (project?.designInsights?.length ?? 0) > 0;
  const isGenerating = project?.steps[9]?.status === 'in_progress' && !hasInsights;
  const canContinue = project?.steps[10]?.status === 'awaiting_input' && hasInsights;

  if (!hasInsights && !isGenerating) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-display font-semibold text-surface-900">Design Insights</h2>
          <p className="text-sm text-surface-500 mt-0.5">AI will generate heat maps, requirement matrices, and design guidelines from the analysis results.</p>
        </div>
        <Card>
          <CardBody className="py-12 flex flex-col items-center text-center max-w-md mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mb-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#4263eb" strokeWidth="1.5"><path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
            </div>
            <h3 className="text-base font-medium text-surface-800">Generate Design Insights</h3>
            <p className="text-sm text-surface-500 mt-1">The AI agent will synthesize analysis results into actionable design insights and guidelines.</p>
            <Button size="lg" className="mt-4" onClick={() => insightsMutation.mutate()} disabled={insightsMutation.isPending}>
              {insightsMutation.isPending ? 'Generating...' : 'Generate Insights'}
            </Button>
          </CardBody>
        </Card>
      </div>
    );
  }

  if (isGenerating) {
    return (
      <div className="space-y-6">
        <h2 className="text-xl font-display font-semibold text-surface-900">Design Insights</h2>
        <Card>
          <CardBody className="py-12 flex flex-col items-center text-center">
            <LoadingSpinner size="lg" />
            <h3 className="text-base font-medium text-surface-800 mt-4">Generating Design Insights</h3>
            <p className="text-sm text-surface-500 mt-1">Synthesizing heat maps, matrices, and guidelines...</p>
          </CardBody>
        </Card>
      </div>
    );
  }

  const insights = project?.designInsights ?? [];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-display font-semibold text-surface-900">Design Insights</h2>
          <p className="text-sm text-surface-500 mt-0.5">AI-synthesized patterns and guidelines from workshop data</p>
        </div>
        {canContinue && (
          <Button variant="secondary" size="sm" onClick={() => navigate(`/project/${id}/refine`)}>
            Continue to Refinement →
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {insights.map((insight) => (
          <InsightCard key={insight.id} insight={insight} />
        ))}
      </div>
    </div>
  );
}

function InsightCard({ insight }: { insight: DesignInsight }) {
  const typeLabels: Record<string, string> = { heatmap: 'Heat Map', stacked_chart: 'Stacked Chart', matrix: 'Matrix', guideline: 'Guideline' };
  const typeBadges: Record<string, { variant: 'default' | 'success' | 'warning' | 'info'; label: string }> = {
    heatmap: { variant: 'info', label: 'Heat Map' },
    stacked_chart: { variant: 'success', label: 'Chart' },
    matrix: { variant: 'warning', label: 'Matrix' },
    guideline: { variant: 'default', label: 'Guideline' },
  };

  return (
    <Card>
      <CardBody>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display font-semibold text-surface-900">{insight.title}</h3>
          <Badge variant={typeBadges[insight.type]?.variant ?? 'default'}>{typeBadges[insight.type]?.label ?? insight.type}</Badge>
        </div>
        {insight.description && <p className="text-xs text-surface-500 mb-3">{insight.description}</p>}
        {insight.type === 'heatmap' && insight.data && <HeatMapCard data={insight.data as { rows: string[]; cols: string[]; values: number[][] }} />}
        {insight.type === 'stacked_chart' && insight.data && <StackedChartCard data={insight.data as { categories: string[]; groups: Record<string, number[]> }} />}
        {insight.type === 'matrix' && insight.data && <MatrixCard data={insight.data as { needs: string[]; pedestrian: string[]; cyclist: string[]; driver: string[]; elderly: string[] }} />}
        {insight.type === 'guideline' && insight.data && <GuidelineCard data={insight.data as { principles: string[] }} />}
      </CardBody>
    </Card>
  );
}
