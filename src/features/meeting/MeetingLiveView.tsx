import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import Card, { CardBody } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const EMOTION_COLORS: Record<string, string> = {
  Confidence: '#10b981', Excitement: '#f59e0b', Trust: '#4263eb',
  Relief: '#22c55e', Confusion: '#8b5cf6', Anxiety: '#ef4444',
  Discomfort: '#ec4899', Concern: '#f97316',
};

const emotionBadgeVariant = (emotion: string): 'default' | 'success' | 'warning' | 'info' => {
  if (['Confidence', 'Excitement', 'Trust', 'Relief'].includes(emotion)) return 'success';
  if (['Confusion', 'Anxiety', 'Discomfort', 'Concern'].includes(emotion)) return 'warning';
  return 'default';
};

export default function MeetingLiveView() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: meeting, isLoading } = useQuery({
    queryKey: ['meeting', id],
    queryFn: () => api.createMeeting('', { platform: '', url: '', title: '' }).catch(() =>
      fetch(`/api/meetings/${id}`).then(r => r.json())
    ),
  });

  // Direct fetch fallback since api.createMeeting is project-scoped
  const { data: meetingDirect, isLoading: loadingDirect } = useQuery({
    queryKey: ['meetingDirect', id],
    queryFn: async () => {
      const res = await fetch(`/api/meetings/${id}`);
      if (!res.ok) throw new Error('Meeting not found');
      return res.json();
    },
    enabled: !meeting,
  });

  const m = meetingDirect ?? meeting;
  const isBusy = isLoading || loadingDirect;

  if (isBusy) return <LoadingSpinner size="lg" className="mt-24" />;
  if (!m) return <div className="p-8 text-surface-700">Meeting not found.</div>;

  const transcript = m.transcript ?? [];
  const sentiment = m.sentiment ?? 0.5;
  const sentimentLabel = sentiment > 0.6 ? 'Positive' : sentiment > 0.4 ? 'Neutral' : 'Negative';
  const sentimentColor = sentiment > 0.6 ? 'text-emerald-600' : sentiment > 0.4 ? 'text-amber-600' : 'text-red-600';

  // Speaker timeline
  const speakers = [...new Set(transcript.map((t: { speaker: string }) => t.speaker))];
  const speakerColors = ['#4263eb', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444'];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="text-surface-400 hover:text-surface-600 cursor-pointer">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5m7-7l-7 7 7 7"/></svg>
          </button>
          <div>
            <h2 className="text-xl font-display font-semibold text-surface-900">{m.title}</h2>
            <div className="flex items-center gap-2 mt-0.5">
              <Badge>{m.platform === 'zoom' ? 'Zoom' : m.platform === 'teams' ? 'Teams' : 'Meet'}</Badge>
              <Badge variant={m.status === 'active' ? 'info' : 'success'}>{m.status === 'active' ? 'Live' : 'Completed'}</Badge>
              <span className={`text-sm font-medium ${sentimentColor}`}>Sentiment: {sentimentLabel} ({(sentiment * 100).toFixed(0)}%)</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Transcript */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardBody>
              <h3 className="font-display font-semibold text-surface-900 mb-3">Transcript ({transcript.length} segments)</h3>
              <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
                {transcript.map((line: { timestamp: string; speaker: string; text: string }, i: number) => {
                  const si = speakers.indexOf(line.speaker);
                  const color = speakerColors[si % speakerColors.length];
                  return (
                    <div key={i} className="flex gap-3 p-2.5 rounded-lg hover:bg-surface-50 transition-colors">
                      <div className="shrink-0 text-right w-14">
                        <p className="text-xs font-mono text-surface-400">{line.timestamp}</p>
                        <span className="inline-block w-2.5 h-2.5 rounded-full mt-1" style={{ background: color }} />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-medium" style={{ color }}>{line.speaker}</p>
                        <p className="text-sm text-surface-700 mt-0.5">{line.text}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Sentiment */}
          <Card>
            <CardBody>
              <h3 className="font-display font-semibold text-surface-900 mb-3">Sentiment</h3>
              <div className="w-full bg-surface-100 rounded-full h-3 overflow-hidden">
                <div className={`h-full rounded-full ${sentiment > 0.6 ? 'bg-emerald-500' : sentiment > 0.4 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${sentiment * 100}%` }} />
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-xs text-surface-400">Negative</span>
                <span className="text-xs text-surface-400">Neutral</span>
                <span className="text-xs text-surface-400">Positive</span>
              </div>
            </CardBody>
          </Card>

          {/* Speakers */}
          <Card>
            <CardBody>
              <h3 className="font-display font-semibold text-surface-900 mb-3">Speakers ({speakers.length})</h3>
              <div className="space-y-2">
                {speakers.map((s: string, i: number) => {
                  const count = transcript.filter((t: { speaker: string }) => t.speaker === s).length;
                  const color = speakerColors[i % speakerColors.length];
                  return (
                    <div key={s} className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color }} />
                      <span className="text-sm text-surface-700 flex-1">{s}</span>
                      <span className="text-xs text-surface-400">{count} segments</span>
                    </div>
                  );
                })}
              </div>
            </CardBody>
          </Card>

          {/* Emotion distribution */}
          <Card>
            <CardBody>
              <h3 className="font-display font-semibold text-surface-900 mb-3">Emotion Tags</h3>
              <div className="flex flex-wrap gap-1.5">
                {Array.from(new Set(transcript.map((t: { text: string }) => {
                  // Simple keyword-based emotion tagging for display
                  const text = t.text.toLowerCase();
                  if (text.includes('confused') || text.includes('uncertainty')) return 'Confusion';
                  if (text.includes('confident') || text.includes('safe')) return 'Confidence';
                  if (text.includes('worried') || text.includes('rain')) return 'Anxiety';
                  if (text.includes('exciting') || text.includes('future')) return 'Excitement';
                  if (text.includes('trust') || text.includes('predictable')) return 'Trust';
                  if (text.includes('help') || text.includes('pattern')) return 'Relief';
                  if (text.includes('loud') || text.includes('startled')) return 'Discomfort';
                  if (text.includes('great') || text.includes('intuitive')) return 'Excitement';
                  return null;
                }).filter(Boolean))).map((emo: string) => (
                  <span key={emo} className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium" style={{ background: `${EMOTION_COLORS[emo]}15`, color: EMOTION_COLORS[emo] }}>
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: EMOTION_COLORS[emo] }} />
                    {emo}
                  </span>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
