import type { AnalysisResults } from '../../types/project';
import Card, { CardBody } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip,
} from 'recharts';

interface Props {
  analysis: AnalysisResults['emotion'];
}

const EMOTION_COLORS: Record<string, string> = {
  Confidence: '#10b981',
  Excitement: '#f59e0b',
  Trust: '#4263eb',
  Relief: '#22c55e',
  Confusion: '#8b5cf6',
  Anxiety: '#ef4444',
  Discomfort: '#ec4899',
  Concern: '#f97316',
};

export default function EmotionDetectionTab({ analysis }: Props) {
  if (!analysis) return null;

  const { segments, overallSentiment } = analysis;

  // Aggregate emotions for pie chart
  const emotionCounts: Record<string, number> = {};
  segments.forEach((s) => {
    emotionCounts[s.emotion] = (emotionCounts[s.emotion] ?? 0) + 1;
  });
  const pieData = Object.entries(emotionCounts).map(([name, value]) => ({ name, value }));

  const sentimentLabel = overallSentiment > 0.6 ? 'Positive' : overallSentiment > 0.4 ? 'Neutral' : 'Negative';
  const sentimentColor = overallSentiment > 0.6 ? 'bg-emerald-50 text-emerald-700' : overallSentiment > 0.4 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700';

  return (
    <div className="space-y-5">
      {/* Sentiment overview */}
      <Card>
        <CardBody>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display font-semibold text-surface-900">Overall Sentiment</h3>
              <p className="text-xs text-surface-500 mt-0.5">Based on {segments.length} transcript segments</p>
            </div>
            <div className="text-right">
              <span className={`inline-flex px-3 py-1 rounded-full text-sm font-semibold ${sentimentColor}`}>
                {sentimentLabel} ({(overallSentiment * 100).toFixed(0)}%)
              </span>
            </div>
          </div>
          <div className="mt-4 w-full bg-surface-100 rounded-full h-2 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${overallSentiment * 100}%` }}
            />
          </div>
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Emotion distribution */}
        <Card>
          <CardBody>
            <h3 className="font-display font-semibold text-surface-900 mb-4">Emotion Distribution</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%" cy="50%"
                    outerRadius={90}
                    label={({ name, value }) => `${name}: ${value}`}
                    labelLine={false}
                  >
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={EMOTION_COLORS[entry.name] ?? PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>

        {/* Transcript with emotion annotations */}
        <Card>
          <CardBody>
            <h3 className="font-display font-semibold text-surface-900 mb-3">Transcript Segments</h3>
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {segments.map((s, i) => (
                <div key={i} className="p-2.5 rounded-lg bg-surface-50 border border-surface-100">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono text-surface-400">{s.timestamp}</span>
                    <span className="text-xs font-medium text-surface-600">{s.speaker}</span>
                    <Badge
                      variant={
                        ['Confidence', 'Excitement', 'Trust', 'Relief'].includes(s.emotion) ? 'success' :
                        ['Confusion', 'Anxiety', 'Discomfort', 'Concern'].includes(s.emotion) ? 'warning' : 'default'
                      }
                    >
                      {s.emotion}
                    </Badge>
                    <span className="text-xs text-surface-400 ml-auto">{(s.confidence * 100).toFixed(0)}%</span>
                  </div>
                  <p className="text-sm text-surface-700">"{s.text}"</p>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

const PIE_COLORS = ['#4263eb', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#6b7280', '#ef4444', '#f97316'];
