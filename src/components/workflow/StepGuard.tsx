import { Navigate } from 'react-router-dom';
import type { WorkflowStep } from '../../types/project';

interface StepGuardProps {
  currentStep: WorkflowStep;
  requiredStep: WorkflowStep;
  children: React.ReactNode;
}

export default function StepGuard({ currentStep, requiredStep, children }: StepGuardProps) {
  if (currentStep < requiredStep) {
    return <Navigate to={`..`} replace />;
  }
  return <>{children}</>;
}
