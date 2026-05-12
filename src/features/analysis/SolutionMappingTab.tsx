import type { AnalysisResults } from '../../types/project';
import Card, { CardBody } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';

interface Props {
  analysis: AnalysisResults['ehmiMapping'];
}

export default function SolutionMappingTab({ analysis }: Props) {
  if (!analysis) return null;

  const { mappings } = analysis;

  // Group by need
  const needGroups: Record<string, typeof mappings> = {};
  mappings.forEach((m) => {
    (needGroups[m.needDescription] ??= []).push(m);
  });

  return (
    <div className="space-y-5">
      <Card>
        <CardBody>
          <h3 className="font-display font-semibold text-surface-900 mb-1">Needs-to-Solution Mapping</h3>
          <p className="text-xs text-surface-500 mb-4">
            {mappings.length} mappings across {Object.keys(needGroups).length} user needs
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-surface-200">
                  <th className="text-left py-2 px-3 font-medium text-surface-500">User Need</th>
                  <th className="text-left py-2 px-3 font-medium text-surface-500">Solution</th>
                  <th className="text-right py-2 px-3 font-medium text-surface-500">Relevance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100">
                {mappings.map((m, i) => (
                  <tr key={i} className="hover:bg-surface-50 transition-colors">
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-surface-400">{m.needId}</span>
                        <span className="text-surface-700">{m.needDescription}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-surface-400">{m.solutionId}</span>
                        <span className="text-surface-700">{m.solutionDescription}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 bg-surface-100 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${m.relevance >= 0.85 ? 'bg-emerald-500' : m.relevance >= 0.7 ? 'bg-primary-500' : 'bg-amber-500'}`}
                            style={{ width: `${m.relevance * 100}%` }}
                          />
                        </div>
                        <span className={`text-xs font-medium ${m.relevance >= 0.85 ? 'text-emerald-600' : m.relevance >= 0.7 ? 'text-primary-600' : 'text-amber-600'}`}>
                          {(m.relevance * 100).toFixed(0)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>

      {/* Need group summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {Object.entries(needGroups).map(([need, items]) => {
          const bestMatch = items.reduce((best, curr) => curr.relevance > best.relevance ? curr : best, items[0]);
          return (
            <Card key={need}>
              <CardBody>
                <p className="text-sm font-medium text-surface-800">{need}</p>
                <p className="text-xs text-surface-500 mt-1">{items.length} solution(s) mapped</p>
                <div className="mt-2 pt-2 border-t border-surface-100">
                  <p className="text-xs text-surface-400">Best match:</p>
                  <p className="text-xs text-surface-700 mt-0.5">{bestMatch.solutionDescription}</p>
                  <Badge variant={bestMatch.relevance >= 0.85 ? 'success' : bestMatch.relevance >= 0.7 ? 'info' : 'warning'} className="mt-1.5">
                    {(bestMatch.relevance * 100).toFixed(0)}% relevance
                  </Badge>
                </div>
              </CardBody>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
