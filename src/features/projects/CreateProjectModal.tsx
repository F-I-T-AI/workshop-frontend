import { useState, FormEvent } from 'react';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import type { WorkshopContext, WorkshopType, WorkshopPurpose } from '../../types/project';

interface CreateProjectData {
  name: string;
  description?: string;
  workshopContext?: WorkshopContext;
}

interface CreateProjectModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CreateProjectData) => void;
  loading: boolean;
}

const WORKSHOP_TYPES: { value: WorkshopType; label: string; desc: string }[] = [
  { value: 'co-design', label: 'Co-Design', desc: 'Collaborative design with stakeholders' },
  { value: 'academic', label: 'Academic Workshop', desc: 'Research-focused data collection' },
  { value: 'industry', label: 'Industry Workshop', desc: 'Product-driven design iteration' },
  { value: 'hackathon', label: 'Hackathon', desc: 'Intensive prototyping sprint' },
  { value: 'focus-group', label: 'Focus Group', desc: 'Targeted user feedback session' },
];

const WORKSHOP_PURPOSES: { value: WorkshopPurpose; label: string }[] = [
  { value: 'academic', label: 'Academic Research' },
  { value: 'commercial', label: 'Commercial Product' },
  { value: 'government', label: 'Government / Policy' },
  { value: 'nonprofit', label: 'Non-profit / Social' },
];

const MEETING_PLATFORMS = [
  { value: 'none', label: 'Not needed yet' },
  { value: 'zoom', label: 'Zoom' },
  { value: 'teams', label: 'Microsoft Teams' },
  { value: 'google-meet', label: 'Google Meet' },
] as const;

const inputClass = 'w-full h-10 px-3 rounded-lg border border-surface-300 bg-white text-sm text-surface-900 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent';

export default function CreateProjectModal({ open, onClose, onSubmit, loading }: CreateProjectModalProps) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [workshopType, setWorkshopType] = useState<WorkshopType>('co-design');
  const [purpose, setPurpose] = useState<WorkshopPurpose>('academic');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [participantCount, setParticipantCount] = useState('');
  const [domain, setDomain] = useState('');
  const [meetingPlatform, setMeetingPlatform] = useState<string>('none');
  const [location, setLocation] = useState('');

  const canProceed = (s: number) => {
    if (s === 0) return name.trim().length > 0;
    return true;
  };

  const resetAndClose = () => {
    setStep(0);
    setName(''); setDescription(''); setWorkshopType('co-design'); setPurpose('academic');
    setStartDate(''); setEndDate(''); setParticipantCount(''); setDomain('');
    setMeetingPlatform('none'); setLocation('');
    onClose();
  };

  const handleSubmit = () => {
    const ctx: WorkshopContext = {
      type: workshopType,
      purpose,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      participantCount: participantCount ? parseInt(participantCount, 10) : undefined,
      domain: domain.trim() || undefined,
      meetingPlatform: (meetingPlatform === 'none' ? undefined : meetingPlatform) as WorkshopContext['meetingPlatform'],
      location: location.trim() || undefined,
    };
    onSubmit({ name: name.trim(), description: description.trim() || undefined, workshopContext: ctx });
    resetAndClose();
  };

  const stepLabels = ['Basics', 'Workshop Context', 'Review'];

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title="New Workshop Project"
      size="xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="flex gap-1">
            {stepLabels.map((label, i) => (
              <div key={i} className="flex items-center gap-1">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  i < step ? 'bg-primary-600 text-white' : i === step ? 'bg-primary-100 text-primary-700 ring-2 ring-primary-200' : 'bg-surface-100 text-surface-400'
                }`}>{i < step ? '✓' : i + 1}</div>
                <span className={`text-xs ${i === step ? 'text-primary-700 font-medium' : 'text-surface-400'}`}>{label}</span>
                {i < 2 && <div className="w-4 h-px bg-surface-200 mx-1" />}
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            {step > 0 && <Button variant="ghost" onClick={() => setStep(step - 1)}>Back</Button>}
            {step < 2 ? (
              <Button onClick={() => setStep(step + 1)} disabled={!canProceed(step)}>
                Continue
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={loading}>
                {loading ? 'Creating...' : 'Create Project'}
              </Button>
            )}
          </div>
        </div>
      }
    >
      {/* Step 0: Basics */}
      {step === 0 && (
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (canProceed(0)) setStep(1); }} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Project Name <span className="text-red-400">*</span></label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., eHMI L3-L5 Co-Design Workshop Q2 2026" className={inputClass} autoFocus />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Brief workshop description or objectives..." className={`${inputClass} h-24 py-2 resize-none`} />
          </div>
        </form>
      )}

      {/* Step 1: Workshop Context */}
      {step === 1 && (
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-2">Workshop Type</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {WORKSHOP_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setWorkshopType(t.value)}
                  className={`text-left p-3 rounded-lg border transition-all cursor-pointer ${
                    workshopType === t.value
                      ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-200'
                      : 'border-surface-200 hover:border-surface-300 bg-white'
                  }`}
                >
                  <p className={`text-sm font-medium ${workshopType === t.value ? 'text-primary-700' : 'text-surface-800'}`}>{t.label}</p>
                  <p className="text-xs text-surface-500 mt-0.5">{t.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-surface-700 mb-2">Purpose</label>
            <div className="flex flex-wrap gap-2">
              {WORKSHOP_PURPOSES.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setPurpose(p.value)}
                  className={`px-4 py-2 rounded-full text-sm font-medium border transition-all cursor-pointer ${
                    purpose === p.value
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-surface-200 text-surface-600 hover:border-surface-300'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Start Date</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1.5">End Date</label>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Expected Participants</label>
              <input type="number" min="1" value={participantCount} onChange={(e) => setParticipantCount(e.target.value)} placeholder="e.g., 30" className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Domain / Field</label>
              <input type="text" value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="e.g., Autonomous Vehicle eHMI" className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Online Meeting Platform</label>
              <select value={meetingPlatform} onChange={(e) => setMeetingPlatform(e.target.value)} className={inputClass}>
                {MEETING_PLATFORMS.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Location</label>
              <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g., TU Delft / Online" className={inputClass} />
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Review */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="bg-surface-50 rounded-xl p-5 border border-surface-200">
            <h3 className="font-display font-semibold text-surface-900 text-lg">{name}</h3>
            {description && <p className="text-sm text-surface-600 mt-1">{description}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="bg-white rounded-lg border border-surface-200 p-3">
              <p className="text-surface-400 text-xs mb-0.5">Type</p>
              <p className="text-surface-800 font-medium">{WORKSHOP_TYPES.find(t => t.value === workshopType)?.label}</p>
            </div>
            <div className="bg-white rounded-lg border border-surface-200 p-3">
              <p className="text-surface-400 text-xs mb-0.5">Purpose</p>
              <p className="text-surface-800 font-medium">{WORKSHOP_PURPOSES.find(p => p.value === purpose)?.label}</p>
            </div>
            <div className="bg-white rounded-lg border border-surface-200 p-3">
              <p className="text-surface-400 text-xs mb-0.5">Date</p>
              <p className="text-surface-800 font-medium">
                {startDate ? `${startDate}${endDate ? ` — ${endDate}` : ''}` : 'Not set'}
              </p>
            </div>
            <div className="bg-white rounded-lg border border-surface-200 p-3">
              <p className="text-surface-400 text-xs mb-0.5">Participants</p>
              <p className="text-surface-800 font-medium">{participantCount || 'Not set'}</p>
            </div>
            <div className="bg-white rounded-lg border border-surface-200 p-3">
              <p className="text-surface-400 text-xs mb-0.5">Domain</p>
              <p className="text-surface-800 font-medium">{domain || 'Not set'}</p>
            </div>
            <div className="bg-white rounded-lg border border-surface-200 p-3">
              <p className="text-surface-400 text-xs mb-0.5">Meeting Platform</p>
              <p className="text-surface-800 font-medium">{meetingPlatform === 'none' ? 'None' : MEETING_PLATFORMS.find(p => p.value === meetingPlatform)?.label}</p>
            </div>
            {location && (
              <div className="bg-white rounded-lg border border-surface-200 p-3 col-span-2">
                <p className="text-surface-400 text-xs mb-0.5">Location</p>
                <p className="text-surface-800 font-medium">{location}</p>
              </div>
            )}
          </div>
          <p className="text-xs text-surface-400 text-center pt-2">Your AI agent will use these details to tailor the analysis workflow to your workshop context.</p>
        </div>
      )}
    </Modal>
  );
}
