import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import type { DesignInsight } from '../../types/project';
import Card, { CardBody } from '../../components/ui/Card';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from 'recharts';

const CHART_TYPES = [
  { id: 'heatmap', label: 'Needs Heat Map', icon: 'M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z' },
  { id: 'stacked', label: 'Stacked Chart', icon: 'M18 20V10M12 20V4M6 20v-6' },
  { id: 'bar', label: 'Code Frequency', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' },
  { id: 'radar', label: 'Quantitative Radar', icon: 'M12 2l9.5 5.5v5L12 22l-9.5-9.5v-5L12 2z' },
  { id: 'matrix', label: 'Requirement Matrix', icon: 'M3 3h18v18H3V3zm2 2v14h14V5H5zm2 2h4v4H7V7zm6 0h4v4h-4V7zm-6 6h4v4H7v-4zm6 0h4v4h-4v-4z' },
] as const;

const HEAT_COLORS = ['#f0f4ff', '#bac8ff', '#748ffc', '#4263eb', '#364fc7'];
const CATEGORY_COLORS: Record<string, string> = {
  Communication: '#4263eb', Trust: '#10b981', Safety: '#f59e0b',
  Experience: '#8b5cf6', Accessibility: '#ec4899',
};

export default function VisualizationWorkspace() {
  const { id = '' } = useParams<{ id: string }>();
  const [activeChart, setActiveChart] = useState<string>('heatmap');

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: () => api.getProject(id),
  });

  if (isLoading) return <LoadingSpinner size="lg" className="mt-24" />;

  const insights = project?.designInsights ?? [];
  const analysis = project?.analysis;

  const heatmapData = insights.find(i => i.type === 'heatmap')?.data as { rows: string[]; cols: string[]; values: number[][] } | undefined;
  const stackedData = insights.find(i => i.type === 'stacked_chart')?.data as { categories: string[]; groups: Record<string, number[]> } | undefined;
  const matrixData = insights.find(i => i.type === 'matrix')?.data as { needs: string[]; pedestrian: string[]; cyclist: string[]; driver: string[]; elderly: string[] } | undefined;

  const codes = analysis?.thematic?.codes ?? [];
  const chartData = codes.map(c => ({ name: c.code, frequency: c.frequency, category: c.category }));

  const radarData = analysis?.quantitative ? Object.entries(analysis.quantitative.situationalAwareness).map(([k, v]) => ({ metric: k, value: v })) : [];

  const renderViewport = () => {
    if (activeChart === 'heatmap' && heatmapData) {
      const maxVal = Math.max(...heatmapData.values.flat());
      return (
        <div className="overflow-x-auto">
          <table className="w-full text-sm"><thead><tr><th className="p-2" /><th className="p-2" /></tr></thead></table>
          <table className="w-full text-sm">
            <thead><tr><th className="p-2" />{heatmapData.cols.map(c => <th key={c} className="p-2 text-center text-surface-500 font-medium min-w-[100px]">{c}</th>)}</tr></thead>
            <tbody>{heatmapData.rows.map((row, ri) => (
              <tr key={row}><td className="p-2 font-medium text-surface-700">{row}</td>{heatmapData.values[ri]?.map((val, ci) => {
                const intensity = val / maxVal; const ci2 = Math.min(4, Math.floor(intensity * 5));
                return <td key={ci} className="p-1"><div className="rounded-md py-3 text-center font-semibold text-sm" style={{ background: HEAT_COLORS[ci2], color: intensity > 0.6 ? '#fff' : '#212529' }}>{(val * 100).toFixed(0)}%</div></td>;
              })}</tr>
            ))}</tbody>
          </table>
        </div>
      );
    }
    if (activeChart === 'stacked' && stackedData) {
      const d = stackedData.categories.map((cat, i) => { const e: Record<string, number | string> = { name: cat }; Object.entries(stackedData.groups).forEach(([g, v]) => { e[g] = v[i]; }); return e; });
      const groups = Object.keys(stackedData.groups); const colors = ['#4263eb', '#10b981', '#f59e0b', '#ec4899'];
      return <div className="h-96"><ResponsiveContainer><BarChart data={d}><CartesianGrid strokeDasharray="3 3" stroke="#e9ecef" /><XAxis dataKey="name" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 12 }} /><Tooltip contentStyle={{ borderRadius: 8 }} /><Legend />{groups.map((g, i) => <Bar key={g} dataKey={g} stackId="a" fill={colors[i % colors.length]} radius={i === groups.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]} />)}</BarChart></ResponsiveContainer></div>;
    }
    if (activeChart === 'bar' && chartData.length > 0) {
      return <div className="h-96"><ResponsiveContainer><BarChart data={chartData} layout="vertical" margin={{ left: 20 }}><CartesianGrid strokeDasharray="3 3" stroke="#e9ecef" /><XAxis type="number" /><YAxis dataKey="name" type="category" width={60} tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey="frequency" radius={[0, 4, 4, 0]}>{chartData.map((e, i) => <Cell key={i} fill={CATEGORY_COLORS[e.category] ?? '#adb5bd'} />)}</Bar></BarChart></ResponsiveContainer></div>;
    }
    if (activeChart === 'radar' && radarData.length > 0) {
      return <div className="h-96"><ResponsiveContainer><RadarChart data={radarData}><PolarGrid stroke="#e9ecef" /><PolarAngleAxis dataKey="metric" tick={{ fontSize: 12, fill: '#495057' }} /><PolarRadiusAxis angle={30} domain={[0, 'auto']} tick={{ fontSize: 10 }} /><Radar name="Score" dataKey="value" stroke="#4263eb" fill="#4263eb" fillOpacity={0.2} strokeWidth={2} /><Tooltip contentStyle={{ borderRadius: 8 }} /></RadarChart></ResponsiveContainer></div>;
    }
    if (activeChart === 'matrix' && matrixData) {
      const priorityColor: Record<string, string> = { Must: 'bg-red-50 text-red-700 border-red-200', Should: 'bg-amber-50 text-amber-700 border-amber-200', Could: 'bg-surface-50 text-surface-600 border-surface-200' };
      const cols = [{ key: 'pedestrian', label: 'Pedestrians' }, { key: 'cyclist', label: 'Cyclists' }, { key: 'driver', label: 'Drivers' }, { key: 'elderly', label: 'Elderly' }] as const;
      return <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-surface-200"><th className="text-left py-2 px-3 font-medium text-surface-500">Requirement</th>{cols.map(c => <th key={c.key} className="text-center py-2 px-2 font-medium text-surface-500">{c.label}</th>)}</tr></thead><tbody className="divide-y divide-surface-100">{matrixData.needs.map((need, i) => (
        <tr key={i} className="hover:bg-surface-50"><td className="py-2.5 px-3 text-surface-700">{need}</td>{cols.map(c => { const v = (matrixData as Record<string, string[]>)[c.key][i]; return <td key={c.key} className="py-2.5 px-2 text-center"><span className={`inline-block px-2 py-0.5 rounded text-xs font-medium border ${priorityColor[v] ?? 'bg-surface-50 text-surface-500'}`}>{v}</span></td>; })}</tr>
      ))}</tbody></table></div>;
    }
    return <p className="text-surface-500 text-sm text-center py-20">No data available for this visualization.</p>;
  };

  const selectedChart = CHART_TYPES.find(c => c.id === activeChart);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-display font-semibold text-surface-900">Visualization Workspace</h2>
        <p className="text-sm text-surface-500 mt-0.5">Explore and compare workshop data visualizations</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        <div className="lg:col-span-1 space-y-2">
          <h3 className="text-sm font-medium text-surface-700 mb-1">Select Chart</h3>
          {CHART_TYPES.map(c => (
            <button key={c.id} onClick={() => setActiveChart(c.id)} className={`w-full text-left p-3 rounded-lg border transition-all cursor-pointer flex items-center gap-3 ${activeChart === c.id ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-200' : 'border-surface-200 hover:border-surface-300 bg-white'}`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className={activeChart === c.id ? 'text-primary-600' : 'text-surface-400'}><path d={c.icon} /></svg>
              <span className={`text-sm font-medium ${activeChart === c.id ? 'text-primary-700' : 'text-surface-700'}`}>{c.label}</span>
            </button>
          ))}
        </div>

        <div className="lg:col-span-3">
          <Card>
            <CardBody>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-semibold text-surface-900">{selectedChart?.label}</h3>
              </div>
              {renderViewport()}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
