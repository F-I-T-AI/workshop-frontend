import { WORKFLOW_STEPS, type WorkflowStep } from '../../types/project';

interface StepStatusCardProps {
  currentStep: WorkflowStep;
  status: string;
}

export default function StepStatusCard({ currentStep, status }: StepStatusCardProps) {
  const stepInfo = WORKFLOW_STEPS.find((s) => s.step === currentStep);
  if (!stepInfo) return null;

  const statusLabel: Record<string, string> = {
    pending: 'Waiting to start',
    in_progress: 'In progress...',
    awaiting_input: 'Awaiting your input',
    completed: 'Completed',
  };

  const statusColor: Record<string, string> = {
    pending: 'text-surface-400',
    in_progress: 'text-primary-600',
    awaiting_input: 'text-amber-600',
    completed: 'text-emerald-600',
  };

  return (
    <div className="bg-white border border-surface-200 rounded-xl p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-surface-500 uppercase tracking-wide font-medium">
            Step {currentStep} of 15
          </p>
          <h3 className="text-lg font-semibold text-surface-900 mt-1 font-display">{stepInfo.label}</h3>
        </div>
        <span className={`text-sm font-medium ${statusColor[status] ?? 'text-surface-400'}`}>
          {statusLabel[status] ?? status}
        </span>
      </div>
      {status === 'in_progress' && (
        <div className="mt-3 w-full bg-surface-100 rounded-full h-1.5 overflow-hidden">
          <div className="h-full bg-primary-500 rounded-full animate-pulse w-2/3" />
        </div>
      )}
    </div>
  );
}
