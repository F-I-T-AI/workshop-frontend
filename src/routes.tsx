import { Routes, Route } from 'react-router-dom';
import ProjectListPage from './features/projects/ProjectListPage';
import ProjectLayout from './features/projects/ProjectLayout';
import ProjectDashboard from './features/projects/ProjectDashboard';
import UploadManagerPage from './features/upload/UploadManagerPage';
import GoalDefinitionPage from './features/goal/GoalDefinitionPage';
import AnalysisDashboardPage from './features/analysis/AnalysisDashboardPage';
import ExpertReviewPage from './features/review/ExpertReviewPage';
import DesignInsightsPage from './features/insights/DesignInsightsPage';
import VisualizationWorkspace from './features/visualizations/VisualizationWorkspace';
import PrototypeRefinementPage from './features/refine/PrototypeRefinementPage';
import ExportHubPage from './features/export/ExportHubPage';
import MeetingLiveView from './features/meeting/MeetingLiveView';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<ProjectListPage />} />
      <Route path="/project/:id" element={<ProjectLayout />}>
        <Route index element={<ProjectDashboard />} />
        <Route path="upload" element={<UploadManagerPage />} />
        <Route path="define-goal" element={<GoalDefinitionPage />} />
        <Route path="analyze" element={<AnalysisDashboardPage />} />
        <Route path="review" element={<ExpertReviewPage />} />
        <Route path="insights" element={<DesignInsightsPage />} />
        <Route path="visualizations" element={<VisualizationWorkspace />} />
        <Route path="refine" element={<PrototypeRefinementPage />} />
        <Route path="export" element={<ExportHubPage />} />
      </Route>
      <Route path="/meeting/:id" element={<MeetingLiveView />} />
    </Routes>
  );
}
