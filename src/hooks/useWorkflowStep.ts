import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export function useWorkflowStep() {
  const { id } = useParams<{ id: string }>();

  const { data: project, isLoading, error } = useQuery({
    queryKey: ['project', id],
    queryFn: () => api.getProject(id!),
    enabled: !!id,
  });

  return {
    project,
    currentStep: project?.workflowStep ?? 1,
    steps: project?.steps ?? {},
    isLoading,
    error,
  };
}
