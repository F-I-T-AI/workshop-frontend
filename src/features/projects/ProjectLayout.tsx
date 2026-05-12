import { Outlet } from 'react-router-dom';
import { useWorkflowStep } from '../../hooks/useWorkflowStep';
import WorkflowStepper from '../../components/workflow/WorkflowStepper';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { useNavigate } from 'react-router-dom';
import { useParams } from 'react-router-dom';
import type { WorkflowStep } from '../../types/project';

export default function ProjectLayout() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { project, currentStep, steps, isLoading } = useWorkflowStep();

  if (isLoading) return <LoadingSpinner size="lg" className="mt-24" />;
  if (!project) return null;

  const handleStepClick = (step: WorkflowStep) => {
    const routes: Record<number, string> = {
      1: `/project/${id}`,
      2: `/project/${id}/upload`,
      5: `/project/${id}/define-goal`,
      7: `/project/${id}/analyze`,
      9: `/project/${id}/insights`,
      10: `/project/${id}/refine`,
      11: `/project/${id}/review`,
      15: `/project/${id}/export`,
    };
    navigate(routes[step] ?? `/project/${id}`);
  };

  return (
    <div>
      <div className="bg-white border-b border-surface-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 flex items-center gap-6 h-16">
          <button
            onClick={() => navigate('/')}
            className="text-surface-400 hover:text-surface-600 transition-colors shrink-0 cursor-pointer"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M19 12H5m7-7l-7 7 7 7"/></svg>
          </button>
          <h1 className="font-display font-semibold text-surface-900 text-lg truncate">{project.name}</h1>
        </div>
        <div className="max-w-7xl mx-auto px-6 pb-2">
          <WorkflowStepper
            currentStep={currentStep}
            steps={steps}
            onStepClick={handleStepClick}
          />
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-6 py-6">
        <Outlet context={{ project, currentStep, steps }} />
      </div>
    </div>
  );
}
