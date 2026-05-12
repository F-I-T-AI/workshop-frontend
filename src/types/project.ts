export const WORKFLOW_STEPS = [
  { step: 1, label: 'Project Created', icon: 'folder-open' },
  { step: 2, label: 'Upload Materials', icon: 'upload' },
  { step: 3, label: 'Preprocessing', icon: 'cog' },
  { step: 4, label: 'Metadata Stored', icon: 'database' },
  { step: 5, label: 'Define Goal', icon: 'target' },
  { step: 6, label: 'Generate Materials', icon: 'sparkles' },
  { step: 7, label: 'Analyze Data', icon: 'chart-bar' },
  { step: 8, label: 'Quantitative Analysis', icon: 'calculator' },
  { step: 9, label: 'Design Insights', icon: 'lightbulb' },
  { step: 10, label: 'Refine Prototypes', icon: 'pencil' },
  { step: 11, label: 'Expert Review', icon: 'clipboard-check' },
  { step: 12, label: 'Update Metadata', icon: 'refresh' },
  { step: 13, label: 'Iterate', icon: 'loop' },
  { step: 14, label: 'Final Outputs', icon: 'document' },
  { step: 15, label: 'Export', icon: 'download' },
] as const;

export type WorkflowStep = (typeof WORKFLOW_STEPS)[number]['step'];

export type StepStatus = 'pending' | 'in_progress' | 'awaiting_input' | 'completed';

export interface WorkflowStepState {
  status: StepStatus;
  startedAt?: string;
  completedAt?: string;
}

export type WorkshopType = 'co-design' | 'academic' | 'industry' | 'hackathon' | 'focus-group';
export type WorkshopPurpose = 'commercial' | 'academic' | 'government' | 'nonprofit';

export interface WorkshopContext {
  type: WorkshopType;
  purpose: WorkshopPurpose;
  startDate?: string;
  endDate?: string;
  participantCount?: number;
  domain?: string;
  meetingPlatform?: 'zoom' | 'teams' | 'google-meet' | 'none';
  location?: string;
}

export interface GeneratedMaterial {
  id: string;
  type: 'checklist' | 'report_structure' | 'ppt_outline' | 'facilitation_script';
  title: string;
  content: string;
  createdAt: string;
}

export interface ProjectMetadata {
  projectId: string;
  name: string;
  description?: string;
  workshopContext?: WorkshopContext;
  createdAt: string;
  updatedAt: string;
  workflowStep: WorkflowStep;
  steps: Record<number, WorkflowStepState>;
  uploads: UploadItem[];
  goal?: string;
  analysisScope?: string;
  generatedMaterials?: GeneratedMaterial[];
  analysis?: AnalysisResults;
  designInsights?: DesignInsight[];
  designIssues?: DesignIssue[];
  generatedConcepts?: GeneratedConcept[];
  exports: ExportRecord[];
}

export interface UploadItem {
  id: string;
  type: 'road_user_needs' | 'solution_sheets' | 'prototype_images' | 'brainstorm_notes' | 'discussion_recordings' | 'role_play_scripts' | 'questionnaire';
  filename: string;
  path: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  result?: string;
  uploadedAt: string;
}

export interface AnalysisResults {
  thematic?: ThematicAnalysis;
  quantitative?: QuantitativeAnalysis;
  emotion?: EmotionAnalysis;
  ehmiMapping?: EHMIMapping;
}

export interface DesignInsight {
  id: string;
  type: 'heatmap' | 'stacked_chart' | 'matrix' | 'guideline';
  title: string;
  description?: string;
  data?: unknown;
  createdAt: string;
}

export interface DesignIssue {
  id: string;
  severity: 'critical' | 'major' | 'minor';
  description: string;
  affectedUsers?: string[];
  suggestion?: string;
}

export interface GeneratedConcept {
  id: string;
  title: string;
  description: string;
  prompt?: string;
  tags?: string[];
  score?: number;
}

export interface ThematicAnalysis {
  codes: CodeEntry[];
  themes: ThemeEntry[];
  subthemes: SubthemeEntry[];
}

export interface CodeEntry {
  code: string;
  category: string;
  frequency: number;
  description: string;
}

export interface ThemeEntry {
  theme: string;
  subthemes: string[];
  codeCount: number;
}

export interface SubthemeEntry {
  subtheme: string;
  theme: string;
  description: string;
}

export interface QuantitativeAnalysis {
  characteristic: Record<string, number>;
  situationalAwareness: Record<string, number>;
  ehmiPreference: Record<string, number>;
  perceivedSafety: Record<string, number>;
  userExperience: Record<string, number>;
  acceptance: Record<string, number>;
}

export interface EmotionAnalysis {
  segments: EmotionSegment[];
  overallSentiment: number;
}

export interface EmotionSegment {
  timestamp: string;
  speaker: string;
  text: string;
  emotion: string;
  confidence: number;
}

export interface EHMIMapping {
  mappings: {
    needId: string;
    needDescription: string;
    solutionId: string;
    solutionDescription: string;
    relevance: number;
  }[];
}

export interface ExportRecord {
  id: string;
  format: 'docx' | 'pdf' | 'pptx' | 'json' | 'csv';
  status: 'pending' | 'generating' | 'completed' | 'error';
  url?: string;
  createdAt: string;
}

export interface ReviewFeedback {
  id: string;
  itemType: 'theme' | 'requirement' | 'prototype' | 'concept';
  itemId: string;
  action: 'approve' | 'reject' | 'suggest_edit';
  comment: string;
  score?: number;
  reviewer: string;
  createdAt: string;
}

export interface MeetingSession {
  id: string;
  projectId: string;
  platform: 'zoom' | 'teams' | 'google-meet';
  url: string;
  title: string;
  status: 'pending' | 'active' | 'completed';
  transcript?: TranscriptLine[];
  screenshots?: string[];
  sentiment?: number;
}

export interface TranscriptLine {
  timestamp: string;
  speaker: string;
  text: string;
}
