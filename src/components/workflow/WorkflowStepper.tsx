import { WORKFLOW_STEPS, type WorkflowStep } from '../../types/project';

interface WorkflowStepperProps {
  currentStep: WorkflowStep;
  steps: Record<number, { status: string }>;
  onStepClick?: (step: WorkflowStep) => void;
}

const statusColors: Record<string, string> = {
  completed: 'bg-primary-600 border-primary-600 text-white',
  in_progress: 'bg-primary-100 border-primary-600 text-primary-700 ring-2 ring-primary-200',
  awaiting_input: 'bg-amber-100 border-amber-500 text-amber-700',
  pending: 'bg-white border-surface-300 text-surface-400',
};

export default function WorkflowStepper({ currentStep, steps, onStepClick }: WorkflowStepperProps) {
  return (
    <div className="w-full overflow-x-auto">
      <div className="flex items-center min-w-max py-2 px-1">
        {WORKFLOW_STEPS.map((s, i) => {
          const state = steps[s.step]?.status ?? 'pending';
          return (
            <div key={s.step} className="flex items-center">
              <button
                onClick={() => {
                  const isAccessible = state === 'completed' || s.step === currentStep;
                  if (isAccessible && onStepClick) onStepClick(s.step);
                }}
                disabled={state === 'pending' && s.step !== currentStep}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-200 ${statusColors[state] ?? statusColors.pending} ${onStepClick && (state === 'completed' || s.step === currentStep) ? 'cursor-pointer hover:shadow-sm' : ''} ${state === 'completed' ? '' : ''}`}
              >
                <span className={`flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold ${state === 'completed' ? 'bg-white/30' : state === 'in_progress' ? 'bg-primary-600 text-white' : state === 'awaiting_input' ? 'bg-amber-500 text-white' : 'bg-surface-200 text-surface-500'}`}>
                  {state === 'completed' ? '✓' : s.step}
                </span>
                <span className="hidden lg:inline whitespace-nowrap">{s.label}</span>
              </button>
              {i < WORKFLOW_STEPS.length - 1 && (
                <div className={`w-6 h-px mx-1 ${steps[WORKFLOW_STEPS[i + 1]?.step ?? 0]?.status === 'completed' || state === 'completed' ? 'bg-primary-400' : 'bg-surface-200'}`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
