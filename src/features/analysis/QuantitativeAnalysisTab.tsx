import { useState } from 'react';
import type { AnalysisResults } from '../../types/project';
import Card, { CardBody } from '../../components/ui/Card';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  PieChart, Pie, Cell,
} from 'recharts';

interface Props {
  analysis: AnalysisResults['quantitative'];
}

const PIE_COLORS = ['#4263eb', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#6b7280'];

const metricLabels: Record<string, string> = {
  characteristic: 'Participant Demographics',
  situationalAwareness: 'Situational Awareness',
  ehmiPreference: 'Solution Preference',
  perceivedSafety: 'Perceived Safety',
  userExperience: 'User Experience',
  acceptance: 'Acceptance',
};

export default function QuantitativeAnalysisTab({ analysis }: Props) {
  const [activeMetric, setActiveMetric] = useState('situationalAwareness');
  if (!analysis) return null;

  const radarData = Object.entries(analysis.situationalAwareness).map(([k, v]) => ({ metric: k, value: v }));

  const activeData = Object.entries(analysis[activeMetric as keyof typeof analysis] ?? {}).map(([k, v]) => ({ name: k, value: v }));

  return (
    <div className="space-y-5">
      {/* Radar chart — overview */}
      <Card>
        <CardBody>
          <h3 className="font-display font-semibold text-surface-900 mb-1">Quantitative Overview</h3>
          <p className="text-xs text-surface-500 mb-4">Six dimensions from workshop questionnaire data</p>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#e9ecef" />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: '#495057' }} />
                <PolarRadiusAxis angle={30} domain={[0, 'auto']} tick={{ fontSize: 10 }} />
                <Radar name="Score" dataKey="value" stroke="#4263eb" fill="#4263eb" fillOpacity={0.2} strokeWidth={2} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Metric selector */}
        <div className="space-y-2">
          <h3 className="font-display font-semibold text-surface-900">Select Metric</h3>
          {Object.keys(metricLabels).map((key) => (
            <button
              key={key}
              onClick={() => setActiveMetric(key)}
              className={`w-full text-left p-3 rounded-lg border transition-all cursor-pointer ${
                activeMetric === key ? 'border-primary-400 bg-primary-50' : 'border-surface-200 hover:border-surface-300'
              }`}
            >
              <span className={`text-sm font-medium ${activeMetric === key ? 'text-primary-700' : 'text-surface-800'}`}>
                {metricLabels[key]}
              </span>
            </button>
          ))}
        </div>

        {/* Selected metric visualization */}
        <Card>
          <CardBody>
            <h3 className="font-display font-semibold text-surface-900 mb-4">{metricLabels[activeMetric]}</h3>
            <div className="h-64">
              {activeMetric === 'ehmiPreference' || activeMetric === 'perceivedSafety' || activeMetric === 'userExperience' || activeMetric === 'acceptance' ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={activeData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%" cy="50%"
                      outerRadius={80}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {activeData.map((_entry, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activeData} margin={{ left: 10, right: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e9ecef" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                    <Bar dataKey="value" fill="#4263eb" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
