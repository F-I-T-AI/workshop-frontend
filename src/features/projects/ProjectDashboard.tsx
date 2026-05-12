import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useWorkflowStep } from '../../hooks/useWorkflowStep';
import Card, { CardBody } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import SSEProgressPanel from '../../components/workflow/SSEProgressPanel';
import { WORKFLOW_STEPS } from '../../types/project';

export default function ProjectDashboard() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { project, currentStep, steps, isLoading } = useWorkflowStep();

  const advanceMutation = useMutation({
    mutationFn: () => api.triggerNextStep(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
    },
  });

  if (isLoading) return <LoadingSpinner size="lg" className="mt-24" />;
  if (!project) return null;

  const stepInfo = WORKFLOW_STEPS[currentStep - 1];
  const isAwaitingInput = steps[currentStep]?.status === 'awaiting_input';

  const pageRoutes: Record<number, string> = {
    2: `/project/${id}/upload`,
    5: `/project/${id}/define-goal`,
    7: `/project/${id}/analyze`,
    11: `/project/${id}/review`,
    9: `/project/${id}/insights`,
    15: `/project/${id}/export`,
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardBody>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-surface-500 uppercase tracking-wide font-medium">Current Step</p>
              <h2 className="text-xl font-display font-semibold text-surface-900 mt-1">
                Step {currentStep}: {stepInfo?.label}
              </h2>
            </div>
            <Badge variant={isAwaitingInput ? 'warning' : 'info'}>
              {isAwaitingInput ? 'Action Required' : 'In Progress'}
            </Badge>
          </div>
          {isAwaitingInput && pageRoutes[currentStep] && (
            <div className="mt-4 pt-4 border-t border-surface-100">
              <Button size="lg" onClick={() => navigate(pageRoutes[currentStep])}>
                Continue to Step {currentStep}
              </Button>
            </div>
          )}
          {!isAwaitingInput && currentStep < 15 && (
            <div className="mt-4 pt-4 border-t border-surface-100">
              <Button variant="secondary" size="sm" onClick={() => advanceMutation.mutate()} disabled={advanceMutation.isPending}>
                {advanceMutation.isPending ? 'Processing...' : 'Trigger Next Step'}
              </Button>
            </div>
          )}
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardBody>
              <h3 className="font-display font-semibold text-surface-900 mb-3">Project Progress</h3>
              <div className="space-y-2">
                {WORKFLOW_STEPS.map((s) => {
                  const state = steps[s.step]?.status ?? 'pending';
                  const isCurrent = s.step === currentStep;
                  return (
                    <div key={s.step} className="flex items-center gap-3">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        state === 'completed' ? 'bg-primary-600 text-white' :
                        isCurrent ? 'bg-primary-100 text-primary-700 ring-2 ring-primary-200' :
                        'bg-surface-100 text-surface-400'
                      }`}>
                        {state === 'completed' ? '✓' : s.step}
                      </div>
                      <span className={`text-sm flex-1 ${isCurrent ? 'font-medium text-surface-900' : state === 'completed' ? 'text-surface-600' : 'text-surface-400'}`}>
                        {s.label}
                      </span>
                      {state !== 'pending' && (
                        <Badge variant={state === 'completed' ? 'success' : isCurrent ? 'info' : 'default'}>
                          {state === 'completed' ? 'Done' : isCurrent ? 'Active' : state}
                        </Badge>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <h3 className="font-display font-semibold text-surface-900 mb-3">Project Info</h3>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-surface-400">Name</dt><dd className="text-surface-800 font-medium">{project.name}</dd></div>
                <div><dt className="text-surface-400">Created</dt><dd className="text-surface-800">{new Date(project.createdAt).toLocaleDateString()}</dd></div>
                <div><dt className="text-surface-400">Files Uploaded</dt><dd className="text-surface-800">{project.uploads?.length ?? 0}</dd></div>
                <div><dt className="text-surface-400">Exports</dt><dd className="text-surface-800">{project.exports?.length ?? 0}</dd></div>
              </dl>
            </CardBody>
          </Card>
        </div>

        <div>
          <Card>
            <CardBody>
              <h3 className="font-display font-semibold text-surface-900 mb-3">Live Progress</h3>
              <SSEProgressPanel projectId={id} />
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
