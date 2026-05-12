import { useState } from 'react';
import type { AnalysisResults } from '../../types/project';
import Card, { CardBody } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

interface Props {
  analysis: AnalysisResults['thematic'];
}

const CATEGORY_COLORS: Record<string, string> = {
  Communication: '#4263eb',
  Trust: '#10b981',
  Safety: '#f59e0b',
  Experience: '#8b5cf6',
  Accessibility: '#ec4899',
};

export default function ThematicAnalysisTab({ analysis }: Props) {
  const [selectedTheme, setSelectedTheme] = useState<string | null>(null);
  if (!analysis) return null;

  const { codes, themes, subthemes } = analysis;
  const chartData = codes.map((c) => ({ name: c.code, frequency: c.frequency, category: c.category }));

  const filteredSubthemes = selectedTheme
    ? subthemes.filter((s) => s.theme === selectedTheme)
    : subthemes;

  return (
    <div className="space-y-5">
      {/* Code frequency chart */}
      <Card>
        <CardBody>
          <h3 className="font-display font-semibold text-surface-900 mb-1">Code Frequency Distribution</h3>
          <p className="text-xs text-surface-500 mb-4">{codes.length} codes extracted across {themes.length} themes</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e9ecef" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={60} tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: '1px solid #dee2e6', fontSize: 12 }}
                  formatter={(value: number, _name: string, props: { payload?: { category?: string } }) => [`${value} mentions`, props.payload?.category ?? '']}
                />
                <Bar dataKey="frequency" radius={[0, 4, 4, 0]}>
                  {chartData.map((entry, i) => (
                    <Cell key={i} fill={CATEGORY_COLORS[entry.category] ?? '#adb5bd'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            {Object.entries(CATEGORY_COLORS).map(([cat, color]) => (
              <span key={cat} className="flex items-center gap-1 text-xs text-surface-600">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
                {cat}
              </span>
            ))}
          </div>
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Themes */}
        <Card>
          <CardBody>
            <h3 className="font-display font-semibold text-surface-900 mb-3">Themes & Subthemes</h3>
            <div className="space-y-3">
              {themes.map((t) => {
                const isSelected = selectedTheme === t.theme;
                return (
                  <button
                    key={t.theme}
                    onClick={() => setSelectedTheme(isSelected ? null : t.theme)}
                    className={`w-full text-left p-3 rounded-lg border transition-all cursor-pointer ${
                      isSelected ? 'border-primary-400 bg-primary-50' : 'border-surface-200 hover:border-surface-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-surface-800">{t.theme}</span>
                      <Badge>{t.codeCount} codes</Badge>
                    </div>
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {t.subthemes.map((st) => (
                        <span key={st} className="text-xs px-2 py-0.5 rounded bg-surface-100 text-surface-500">{st}</span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </CardBody>
        </Card>

        {/* Subtheme details */}
        <Card>
          <CardBody>
            <h3 className="font-display font-semibold text-surface-900 mb-3">
              {selectedTheme ? `${selectedTheme} — Details` : 'Subtheme Details'}
            </h3>
            <div className="space-y-2">
              {filteredSubthemes.map((s) => (
                <div key={s.subtheme} className="p-3 rounded-lg bg-surface-50 border border-surface-100">
                  <p className="text-sm font-medium text-surface-800">{s.subtheme}</p>
                  <p className="text-xs text-surface-500 mt-0.5">{s.description}</p>
                  <span className="inline-block text-xs text-surface-400 mt-1">Theme: {s.theme}</span>
                </div>
              ))}
            </div>
            {selectedTheme && (
              <p className="text-xs text-surface-400 mt-2">Click theme again to show all subthemes</p>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
