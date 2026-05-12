import { useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import type { ProjectMetadata } from '../../types/project';
import Card, { CardBody } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import ProgressBar from '../../components/ui/ProgressBar';

type ExportFormat = 'docx' | 'pdf' | 'pptx' | 'json' | 'csv';

interface ExportConfig {
  format: ExportFormat;
  label: string;
  desc: string;
  icon: string;
  color: string;
}

const EXPORT_CONFIGS: ExportConfig[] = [
  { format: 'docx', label: 'Word Report', desc: 'Structured report with all analysis', icon: 'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z', color: '#2b579a' },
  { format: 'pdf', label: 'PDF Report', desc: 'Formatted PDF for sharing', icon: 'M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z', color: '#e74c3c' },
  { format: 'pptx', label: 'PowerPoint', desc: 'Presentation with charts and insights', icon: 'M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z', color: '#d24726' },
  { format: 'json', label: 'JSON Metadata', desc: 'Complete project data as JSON', icon: 'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z', color: '#f39c12' },
  { format: 'csv', label: 'CSV Data', desc: 'Analysis tables as CSV', icon: 'M9 17v-2a2 2 0 00-2-2H5a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z', color: '#27ae60' },
];

const SECTION_OPTIONS = [
  { key: 'overview', label: 'Project Overview' },
  { key: 'goal', label: 'Workshop Goal' },
  { key: 'thematic', label: 'Thematic Analysis' },
  { key: 'quantitative', label: 'Quantitative Analysis' },
  { key: 'emotion', label: 'Emotion Detection' },
  { key: 'mapping', label: 'Solution Mapping' },
  { key: 'insights', label: 'Design Insights' },
  { key: 'refinement', label: 'Prototype Refinement' },
  { key: 'concepts', label: 'Generated Concepts' },
];

interface ExportJob {
  format: ExportFormat;
  status: 'pending' | 'generating' | 'completed' | 'error';
  url?: string;
  filename?: string;
}

export default function ExportHubPage() {
  const { id = '' } = useParams<{ id: string }>();
  const [selectedFormats, setSelectedFormats] = useState<Set<ExportFormat>>(new Set());
  const [sections, setSections] = useState<Set<string>>(new Set(SECTION_OPTIONS.map(s => s.key)));
  const [jobs, setJobs] = useState<ExportJob[]>([]);

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: () => api.getProject(id),
  });

  const toggleFormat = (f: ExportFormat) => {
    setSelectedFormats(prev => {
      const next = new Set(prev);
      if (next.has(f)) next.delete(f); else next.add(f);
      return next;
    });
  };

  const toggleSection = (s: string) => {
    setSections(prev => {
      const next = new Set(prev);
      if (next.has(s)) next.delete(s); else next.add(s);
      return next;
    });
  };

  const runExport = useCallback(async (format: ExportFormat, p: ProjectMetadata) => {
    setJobs(prev => [...prev, { format, status: 'generating' }]);

    try {
      let blob: Blob | null = null;
      let filename = `${p.name.replace(/\s+/g, '_')}_export`;

      if (format === 'json') {
        const data = {
          project: {
            name: p.name,
            description: p.description,
            goal: p.goal,
            workshopContext: p.workshopContext,
            analysis: p.analysis,
            designInsights: p.designInsights,
            designIssues: p.designIssues,
            generatedConcepts: p.generatedConcepts,
          },
          exportedAt: new Date().toISOString(),
        };
        blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        filename += '.json';
      } else if (format === 'csv') {
        const { default: Papa } = await import('papaparse');
        const rows = p.analysis?.thematic?.codes.map(c => ({
          Code: c.code,
          Category: c.category,
          Frequency: c.frequency,
          Description: c.description,
        })) ?? [];
        const csv = Papa.unparse(rows);
        blob = new Blob([csv], { type: 'text/csv' });
        filename += '.csv';
      } else if (format === 'docx') {
        const docx = await import('docx');
        const { Document, Paragraph, Packer, HeadingLevel, AlignmentType } = docx;
        const children: docx.Paragraph[] = [
          new Paragraph({ text: p.name, heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER }),
          new Paragraph({ text: `Exported: ${new Date().toLocaleDateString()}`, alignment: AlignmentType.CENTER }),
          new Paragraph(''),
        ];
        if (sections.has('goal') && p.goal) {
          children.push(new Paragraph({ text: 'Workshop Goal', heading: HeadingLevel.HEADING_1 }));
          children.push(new Paragraph(p.goal));
          children.push(new Paragraph(''));
        }
        if (sections.has('thematic') && p.analysis?.thematic) {
          children.push(new Paragraph({ text: 'Thematic Analysis', heading: HeadingLevel.HEADING_1 }));
          p.analysis.thematic.codes.forEach(c => {
            children.push(new Paragraph({ text: `${c.code} (${c.category}) — ${c.frequency} mentions`, heading: HeadingLevel.HEADING_2 }));
            children.push(new Paragraph(c.description));
          });
          children.push(new Paragraph(''));
        }
        if (sections.has('quantitative') && p.analysis?.quantitative) {
          children.push(new Paragraph({ text: 'Quantitative Analysis', heading: HeadingLevel.HEADING_1 }));
          Object.entries(p.analysis.quantitative).forEach(([key, vals]) => {
            children.push(new Paragraph({ text: key, heading: HeadingLevel.HEADING_2 }));
            Object.entries(vals).forEach(([k, v]) => {
              children.push(new Paragraph(`  ${k}: ${v}`));
            });
          });
          children.push(new Paragraph(''));
        }
        if (sections.has('insights') && p.designInsights) {
          children.push(new Paragraph({ text: 'Design Insights', heading: HeadingLevel.HEADING_1 }));
          p.designInsights.forEach(ins => {
            children.push(new Paragraph({ text: ins.title, heading: HeadingLevel.HEADING_2 }));
            if (ins.description) children.push(new Paragraph(ins.description));
          });
        }
        const doc = new Document({ sections: [{ properties: {}, children }] });
        blob = await Packer.toBlob(doc);
        filename += '.docx';
      } else if (format === 'pdf') {
        const { jsPDF } = await import('jspdf');
        const doc = new jsPDF();
        let y = 20;
        doc.setFontSize(18); doc.text(p.name, 20, y); y += 15;
        doc.setFontSize(10); doc.text(`Exported: ${new Date().toLocaleDateString()}`, 20, y); y += 15;
        if (sections.has('goal') && p.goal) {
          doc.setFontSize(14); doc.text('Workshop Goal', 20, y); y += 10;
          doc.setFontSize(10);
          const lines = doc.splitTextToSize(p.goal, 170);
          doc.text(lines, 20, y); y += lines.length * 5 + 10;
        }
        if (sections.has('thematic') && p.analysis?.thematic) {
          doc.setFontSize(14); doc.text('Thematic Analysis', 20, y); y += 10;
          doc.setFontSize(10);
          p.analysis.thematic.codes.forEach(c => {
            if (y > 270) { doc.addPage(); y = 20; }
            const text = `${c.code} (${c.category}): ${c.description} — ${c.frequency} mentions`;
            const lines = doc.splitTextToSize(text, 170);
            doc.text(lines, 20, y); y += lines.length * 5 + 5;
          });
          y += 10;
        }
        blob = doc.output('blob');
        filename += '.pdf';
      } else if (format === 'pptx') {
        const PptxGenJS = (await import('pptxgenjs')).default;
        const ppt = new PptxGenJS();
        ppt.layout = 'LAYOUT_16x9';
        const slide1 = ppt.addSlide();
        slide1.addText(p.name, { x: 0.5, y: 2, w: 9, fontSize: 32, bold: true, align: 'center', color: '363636' });
        slide1.addText(`Workshop Export — ${new Date().toLocaleDateString()}`, { x: 0.5, y: 3.5, w: 9, fontSize: 14, align: 'center', color: '868e96' });
        if (sections.has('thematic') && p.analysis?.thematic?.themes) {
          const slide = ppt.addSlide();
          slide.addText('Thematic Analysis', { x: 0.5, y: 0.5, w: 9, fontSize: 24, bold: true, color: '363636' });
          p.analysis.thematic.themes.forEach((t, i) => {
            slide.addText(`${i + 1}. ${t.theme}`, { x: 0.5, y: 1.2 + i * 0.8, w: 9, fontSize: 14, bold: true });
            slide.addText(t.subthemes.join(' · '), { x: 0.5, y: 1.5 + i * 0.8, w: 9, fontSize: 11, color: '868e96' });
          });
        }
        if (sections.has('insights') && p.designInsights) {
          const slide = ppt.addSlide();
          slide.addText('Design Insights', { x: 0.5, y: 0.5, w: 9, fontSize: 24, bold: true, color: '363636' });
          p.designInsights.forEach((ins, i) => {
            slide.addText(`${i + 1}. ${ins.title}`, { x: 0.5, y: 1.2 + i * 0.8, w: 9, fontSize: 14, bold: true });
            if (ins.description) slide.addText(ins.description, { x: 0.5, y: 1.5 + i * 0.8, w: 9, fontSize: 11, color: '868e96' });
          });
        }
        if (sections.has('concepts') && p.generatedConcepts) {
          const slide = ppt.addSlide();
          slide.addText('AI-Generated Concepts', { x: 0.5, y: 0.5, w: 9, fontSize: 24, bold: true, color: '363636' });
          p.generatedConcepts.forEach((c, i) => {
            slide.addText(`${i + 1}. ${c.title} ${c.score ? `(${(c.score * 20).toFixed(0)}%)` : ''}`, { x: 0.5, y: 1.2 + i * 0.8, w: 9, fontSize: 14, bold: true });
            slide.addText(c.description.slice(0, 100) + '...', { x: 0.5, y: 1.5 + i * 0.8, w: 9, fontSize: 11, color: '868e96' });
          });
        }
        blob = await ppt.write({ outputType: 'blob' });
        filename += '.pptx';
      }

      if (blob) {
        const url = URL.createObjectURL(blob);
        setJobs(prev => prev.map(j => j.format === format ? { ...j, status: 'completed', url, filename } : j));
      }
    } catch (err) {
      console.error('Export failed:', err);
      setJobs(prev => prev.map(j => j.format === format ? { ...j, status: 'error' } : j));
    }
  }, [sections]);

  const startExport = async () => {
    if (!project || selectedFormats.size === 0) return;
    for (const format of selectedFormats) {
      await runExport(format, project);
    }
  };

  const download = (job: ExportJob) => {
    if (!job.url || !job.filename) return;
    const a = document.createElement('a');
    a.href = job.url;
    a.download = job.filename;
    a.click();
  };

  if (isLoading) return <LoadingSpinner size="lg" className="mt-24" />;

  const completedJobs = jobs.filter(j => j.status === 'completed');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-display font-semibold text-surface-900">Export Hub</h2>
        <p className="text-sm text-surface-500 mt-0.5">Choose formats and customize content for your workshop deliverables.</p>
      </div>

      {/* Format selection */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {EXPORT_CONFIGS.map(cfg => {
          const selected = selectedFormats.has(cfg.format);
          return (
            <button
              key={cfg.format}
              onClick={() => toggleFormat(cfg.format)}
              className={`text-left p-4 rounded-xl border-2 transition-all cursor-pointer ${
                selected
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-surface-200 hover:border-surface-300 bg-white'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: `${cfg.color}15` }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={cfg.color} strokeWidth="1.5" strokeLinecap="round"><path d={cfg.icon} /></svg>
                </div>
                {selected && <div className="w-5 h-5 rounded-full bg-primary-600 flex items-center justify-center"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><path d="M20 6L9 17l-5-5" /></svg></div>}
              </div>
              <p className={`text-sm font-semibold ${selected ? 'text-primary-700' : 'text-surface-800'}`}>{cfg.label}</p>
              <p className="text-xs text-surface-500 mt-0.5">{cfg.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Section selector */}
      <Card>
        <CardBody>
          <h3 className="font-display font-semibold text-surface-900 mb-3">Content to Include</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {SECTION_OPTIONS.map(s => (
              <label key={s.key} className="flex items-center gap-2 p-2 rounded-lg hover:bg-surface-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sections.has(s.key)}
                  onChange={() => toggleSection(s.key)}
                  className="w-4 h-4 rounded border-surface-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-surface-700">{s.label}</span>
              </label>
            ))}
          </div>
        </CardBody>
      </Card>

      {/* Export action */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-surface-500">{selectedFormats.size} format(s) selected · {sections.size} section(s) included</span>
        <Button
          size="lg"
          onClick={startExport}
          disabled={selectedFormats.size === 0 || jobs.some(j => j.status === 'generating')}
        >
          {jobs.some(j => j.status === 'generating') ? 'Generating...' : 'Start Export'}
        </Button>
      </div>

      {/* Jobs */}
      {jobs.length > 0 && (
        <div className="space-y-2">
          {jobs.map(job => {
            const cfg = EXPORT_CONFIGS.find(c => c.format === job.format);
            return (
              <Card key={job.format}>
                <CardBody className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${cfg?.color}15` }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={cfg?.color} strokeWidth="1.5"><path d={cfg?.icon} /></svg>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-surface-800">{cfg?.label}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      {job.status === 'generating' && <><ProgressBar value={60} className="w-24" /><span className="text-xs text-surface-400">Generating...</span></>}
                      {job.status === 'completed' && <Badge variant="success">Ready</Badge>}
                      {job.status === 'error' && <Badge variant="danger">Failed</Badge>}
                    </div>
                  </div>
                  {job.status === 'completed' && job.url && (
                    <Button size="sm" onClick={() => download(job)}>Download</Button>
                  )}
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      {completedJobs.length > 0 && completedJobs.length === jobs.length && (
        <div className="text-center py-4">
          <p className="text-sm text-emerald-600 font-medium">All exports completed! ✓</p>
        </div>
      )}
    </div>
  );
}
