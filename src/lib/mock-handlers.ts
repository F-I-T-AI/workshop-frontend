import { mockProjects } from './mock-data';
import type { ProjectMetadata, UploadItem, GeneratedMaterial, MeetingSession } from '../types/project';

const STORAGE_KEY = 'workshop_ai_projects';

function load(): ProjectMetadata[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [...mockProjects];
  } catch {
    return [...mockProjects];
  }
}

function save(projects: ProjectMetadata[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}

const projects = load();

const mockMeetings: MeetingSession[] = [
  {
    id: 'mtg-001',
    projectId: 'proj-ehmi-001',
    platform: 'zoom',
    url: 'https://zoom.us/j/1234567890',
    title: 'eHMI Co-Design Session 1',
    status: 'completed',
    transcript: [
      { timestamp: '00:02:15', speaker: 'Moderator', text: 'Welcome everyone. Today we are co-designing eHMI for autonomous vehicles.' },
      { timestamp: '00:05:30', speaker: 'Participant A', text: 'As a pedestrian, I need to know if the car sees me before I cross.' },
      { timestamp: '00:08:45', speaker: 'Participant B', text: 'The projection on the ground is really helpful. I felt safe immediately.' },
      { timestamp: '00:12:20', speaker: 'Participant C', text: 'But what happens when it rains? The projection disappears.' },
      { timestamp: '00:15:10', speaker: 'Participant D', text: 'I think a combination of light and sound would work best for cyclists.' },
      { timestamp: '00:19:40', speaker: 'Participant E', text: 'Color coding is intuitive, but color-blind people need other cues too.' },
      { timestamp: '00:23:55', speaker: 'Moderator', text: 'Great points. Let us move to the next activity.' },
      { timestamp: '00:28:10', speaker: 'Participant A', text: 'Can we test the eye-contact display concept? I think it would build trust.' },
    ],
    sentiment: 0.68,
  },
];

// Simulate preprocessing: transition each pending upload through processing → completed
function simulatePreprocessing(projectId: string) {
  const p = projects.find((x) => x.projectId === projectId);
  if (!p) return;
  const pending = p.uploads.filter((u) => u.status === 'pending');
  if (pending.length === 0) return;

  // Mark all as processing
  pending.forEach((u) => { u.status = 'processing'; });
  p.updatedAt = new Date().toISOString();
  save(projects);

  // Complete them one by one with staggered timing
  pending.forEach((u, i) => {
    setTimeout(() => {
      const proj = projects.find((x) => x.projectId === projectId);
      if (!proj) return;
      const item = proj.uploads.find((x) => x.id === u.id);
      if (!item) return;
      item.status = 'completed';
      item.result = `Processed ${item.filename}`;
      proj.updatedAt = new Date().toISOString();

      // Check if all done
      const allDone = proj.uploads.every((x) => x.status === 'completed' || x.status === 'error');
      if (allDone) {
        proj.steps[2] = { status: 'completed', completedAt: new Date().toISOString() };
        proj.steps[3] = { status: 'completed', completedAt: new Date().toISOString() };
        proj.steps[4] = { status: 'completed', completedAt: new Date().toISOString() };
        proj.steps[5] = { status: 'awaiting_input' };
        proj.workflowStep = 5;
      }
      save(projects);
    }, 1500 * (i + 1));
  });
}

export function setupMockApi() {
  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : (input as Request).url;
    const method = init?.method ?? 'GET';
    const body = init?.body ? JSON.parse(init.body as string) : undefined;

    const mkRes = (data: unknown, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });

    // GET /api/projects
    if (url.endsWith('/api/projects') && method === 'GET') {
      return mkRes(projects);
    }

    // POST /api/projects
    if (url.endsWith('/api/projects') && method === 'POST') {
      const p: ProjectMetadata = {
        projectId: `proj-ehmi-${Date.now()}`,
        name: body.name,
        description: body.description,
        workshopContext: body.workshopContext,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        workflowStep: 1,
        steps: { 1: { status: 'completed', completedAt: new Date().toISOString() }, 2: { status: 'awaiting_input' } },
        uploads: [],
        exports: [],
      };
      projects.unshift(p);
      save(projects);
      return mkRes(p, 201);
    }

    // GET /api/projects/:id
    const projectMatch = url.match(/\/api\/projects\/(proj-[^/]+)$/);
    if (projectMatch && method === 'GET') {
      const p = projects.find((p) => p.projectId === projectMatch[1]);
      return p ? mkRes(p) : mkRes({ message: 'Not found' }, 404);
    }

    // POST /api/projects/:id/uploads
    const uploadMatch = url.match(/\/api\/projects\/(proj-[^/]+)\/uploads$/);
    if (uploadMatch && method === 'POST') {
      const p = projects.find((p) => p.projectId === uploadMatch[1]);
      if (!p) return mkRes({ message: 'Not found' }, 404);
      const type = body.type as UploadItem['type'];
      const files = (body.files as string[]) || [];
      const newUploads: UploadItem[] = files.map((f, i) => ({
        id: `u-${Date.now()}-${i}`,
        type,
        filename: f,
        path: `raw/u-${Date.now()}-${i}`,
        status: 'pending' as const,
        uploadedAt: new Date().toISOString(),
      }));
      p.uploads.push(...newUploads);
      p.updatedAt = new Date().toISOString();
      save(projects);
      return mkRes(newUploads, 201);
    }

    // POST /api/projects/:id/preprocess
    const preprocessMatch = url.match(/\/api\/projects\/(proj-[^/]+)\/preprocess$/);
    if (preprocessMatch && method === 'POST') {
      const p = projects.find((p) => p.projectId === preprocessMatch[1]);
      if (!p) return mkRes({ message: 'Not found' }, 404);
      p.steps[2] = { status: 'completed', completedAt: new Date().toISOString() };
      p.steps[3] = { status: 'in_progress', startedAt: new Date().toISOString() };
      p.workflowStep = 3;
      p.updatedAt = new Date().toISOString();
      save(projects);
      simulatePreprocessing(p.projectId);
      return mkRes(p);
    }

    // POST /api/projects/:id/goal
    const goalMatch = url.match(/\/api\/projects\/(proj-[^/]+)\/goal$/);
    if (goalMatch && method === 'POST') {
      const p = projects.find((p) => p.projectId === goalMatch[1]);
      if (!p) return mkRes({ message: 'Not found' }, 404);
      p.goal = body.goal;
      p.analysisScope = body.analysisScope;
      p.steps[5] = { status: 'completed', completedAt: new Date().toISOString() };
      p.workflowStep = 6;
      p.steps[6] = { status: 'in_progress', startedAt: new Date().toISOString() };
      p.updatedAt = new Date().toISOString();
      save(projects);
      return mkRes(p);
    }

    // POST /api/projects/:id/generate
    const generateMatch = url.match(/\/api\/projects\/(proj-[^/]+)\/generate$/);
    if (generateMatch && method === 'POST') {
      const p = projects.find((p) => p.projectId === generateMatch[1]);
      if (!p) return mkRes({ message: 'Not found' }, 404);
      const domain = p.workshopContext?.domain ?? 'eHMI';
      const now = new Date().toISOString();
      const materials: GeneratedMaterial[] = [
        {
          id: `gm-${Date.now()}-1`,
          type: 'checklist',
          title: 'Material Checklist',
          content: [
            `# ${domain} Workshop Material Checklist`,
            '',
            '## Required Materials',
            '- [x] Road user needs documentation',
            '- [x] eHMI solution sheets / concept cards',
            '- [ ] Prototype images or 3D renders',
            '- [x] Brainstorm session notes',
            '- [ ] Group discussion recordings (audio/video)',
            '- [ ] Role-play interaction scripts',
            '- [x] Questionnaire / survey results',
            '',
            '## Data Quality Checks',
            '- Verify all CSV/Excel files have consistent column headers',
            '- Ensure audio recordings are in supported format (MP3/WAV/M4A)',
            '- Confirm prototype images are high-resolution (>1024px)',
            '- Cross-reference participant IDs across datasets',
          ].join('\n'),
          createdAt: now,
        },
        {
          id: `gm-${Date.now()}-2`,
          type: 'report_structure',
          title: 'Report Structure',
          content: [
            `# ${domain} Workshop — Report Structure`,
            '',
            '## 1. Introduction',
            '  1.1 Workshop context & objectives',
            '  1.2 Participant demographics',
            '  1.3 Methodology overview',
            '',
            '## 2. Road User Needs Analysis',
            '  2.1 Pedestrian needs & concerns',
            '  2.2 Cyclist needs & concerns',
            '  2.3 Driver needs & concerns',
            '  2.4 Prioritized needs hierarchy',
            '',
            '## 3. eHMI Solution Mapping',
            '  3.1 Design concept overview',
            '  3.2 Needs-to-solution mapping matrix',
            '  3.3 Coverage gap analysis',
            '',
            '## 4. Quantitative Findings',
            '  4.1 Situational awareness scores',
            '  4.2 eHMI preference distribution',
            '  4.3 Perceived safety & UX metrics',
            '  4.4 Acceptance factors',
            '',
            '## 5. Design Insights & Guidelines',
            '  5.1 Key design principles',
            '  5.2 Multi-road-user requirement matrix',
            '  5.3 eHMI design guideline',
            '',
            '## 6. Conclusion & Recommendations',
          ].join('\n'),
          createdAt: now,
        },
        {
          id: `gm-${Date.now()}-3`,
          type: 'ppt_outline',
          title: 'Workshop Presentation Outline',
          content: [
            `# ${domain} Workshop — PPT Outline`,
            '',
            '**Slide 1** — Title: Workshop Overview',
            '**Slide 2** — Workshop Objectives & Participants',
            '**Slide 3** — Methodology: Co-design Process',
            '**Slide 4** — Key Road User Needs (Top 10)',
            '**Slide 5** — Needs Heat Map Visualization',
            '**Slide 6** — eHMI Solution Concepts Gallery',
            '**Slide 7** — Needs ↔ Solutions Mapping',
            '**Slide 8** — Quantitative Results Overview',
            '**Slide 9** — Situational Awareness Radar Chart',
            '**Slide 10** — Perceived Safety by eHMI Type',
            '**Slide 11** — Design Insights & Patterns',
            '**Slide 12** — Multi-Road-User Requirement Matrix',
            '**Slide 13** — AI-Generated Design Concepts',
            '**Slide 14** — Design Guidelines Summary',
            '**Slide 15** — Next Steps & Open Questions',
          ].join('\n'),
          createdAt: now,
        },
        {
          id: `gm-${Date.now()}-4`,
          type: 'facilitation_script',
          title: 'Facilitation Script',
          content: [
            `# ${domain} Workshop Facilitation Script`,
            '',
            '## Opening (10 min)',
            '**"Welcome everyone. Today we\'re exploring how autonomous vehicles can communicate their intentions to road users through external Human-Machine Interfaces — eHMI."**',
            '',
            '- Introduce the workshop goal: co-design eHMI for mixed traffic',
            '- Icebreaker: "When you encounter an AV, what do you wish it could tell you?"',
            '',
            '## Part 1: Needs Elicitation (30 min)',
            '- Divide into 3 groups: Pedestrians, Cyclists, Drivers',
            '- Each group: list top 5 communication needs when interacting with AVs',
            '- Share back: each group presents their top 3 needs',
            '',
            '## Part 2: eHMI Concept Review (25 min)',
            '- Present 4-6 eHMI design concepts (visual, auditory, projection)',
            '- Participants rate each concept on: clarity, trust, preference',
            '- Group discussion: "Which concept feels most natural? Why?"',
            '',
            '## Part 3: Co-Design Challenge (30 min)',
            '- Groups design their ideal eHMI using provided templates',
            '- Consider: multi-road-user scenarios (pedestrian + cyclist + AV)',
            '- Sketch or describe the interaction flow',
            '',
            '## Closing (10 min)',
            '- Gallery walk: review all group designs',
            '- Dot voting on most promising concepts',
            '- Thank participants + next steps',
          ].join('\n'),
          createdAt: now,
        },
      ];
      p.generatedMaterials = materials;
      p.steps[6] = { status: 'completed', completedAt: now };
      p.steps[7] = { status: 'in_progress', startedAt: now };
      p.workflowStep = 7;
      p.updatedAt = now;
      save(projects);
      return mkRes(materials, 201);
    }

    // POST /api/projects/:id/analyze
    const analyzeMatch = url.match(/\/api\/projects\/(proj-[^/]+)\/analyze$/);
    if (analyzeMatch && method === 'POST') {
      const p = projects.find((p) => p.projectId === analyzeMatch[1]);
      if (!p) return mkRes({ message: 'Not found' }, 404);
      const now = new Date().toISOString();
      // Simulate analysis completion after brief delay
      p.steps[7] = { status: 'in_progress', startedAt: now };
      p.workflowStep = 7;
      p.updatedAt = now;

      // Attach mock analysis results
      p.analysis = {
        thematic: {
          codes: [
            { code: 'COM-01', category: 'Communication', frequency: 42, description: 'Need for clear communication of intent' },
            { code: 'COM-02', category: 'Communication', frequency: 38, description: 'Visual signals preferred over auditory' },
            { code: 'TRU-01', category: 'Trust', frequency: 35, description: 'Uncertainty about decision-making' },
            { code: 'TRU-02', category: 'Trust', frequency: 28, description: 'Need for predictable behavior patterns' },
            { code: 'SAF-01', category: 'Safety', frequency: 51, description: 'Concern about right-of-way' },
            { code: 'SAF-02', category: 'Safety', frequency: 33, description: 'Visibility in adverse conditions' },
            { code: 'EXP-01', category: 'Experience', frequency: 27, description: 'Novel interaction creates confusion' },
            { code: 'EXP-02', category: 'Experience', frequency: 22, description: 'Learning curve for new patterns' },
            { code: 'ACC-01', category: 'Accessibility', frequency: 19, description: 'Color-blind friendly design needed' },
            { code: 'ACC-02', category: 'Accessibility', frequency: 15, description: 'Audio cues for visually impaired' },
          ],
          themes: [
            { theme: 'Communication Clarity', subthemes: ['Visual Signals', 'Intent Expression', 'Multi-modal Feedback'], codeCount: 5 },
            { theme: 'Trust Building', subthemes: ['Predictability', 'Transparency', 'Reliability'], codeCount: 4 },
            { theme: 'Safety Assurance', subthemes: ['Right-of-Way', 'Visibility', 'Emergency Signals'], codeCount: 6 },
            { theme: 'User Experience', subthemes: ['Intuitiveness', 'Learnability', 'Accessibility'], codeCount: 4 },
          ],
          subthemes: [
            { subtheme: 'Visual Signals', theme: 'Communication Clarity', description: 'Use of lights, projections, and displays' },
            { subtheme: 'Intent Expression', theme: 'Communication Clarity', description: 'Conveying yielding, stopping, or proceeding' },
            { subtheme: 'Predictability', theme: 'Trust Building', description: 'Consistent behavior across scenarios' },
            { subtheme: 'Right-of-Way', theme: 'Safety Assurance', description: 'Priority rules for all road users' },
            { subtheme: 'Intuitiveness', theme: 'User Experience', description: 'Natural understanding without training' },
          ],
        },
        quantitative: {
          characteristic: { 'Male': 18, 'Female': 16, 'Non-binary': 1, 'Age 18-30': 12, 'Age 31-50': 18, 'Age 51+': 5 },
          situationalAwareness: { 'High': 45, 'Medium': 38, 'Low': 12, 'Very High': 28, 'Very Low': 5 },
          ehmiPreference: { 'Light-based': 35, 'Projection-based': 28, 'Screen-based': 22, 'Audio-based': 10, 'Haptic': 5 },
          perceivedSafety: { 'Very Safe': 22, 'Safe': 35, 'Neutral': 18, 'Unsafe': 12, 'Very Unsafe': 3 },
          userExperience: { 'Excellent': 15, 'Good': 32, 'Average': 20, 'Poor': 8, 'Very Poor': 2 },
          acceptance: { 'Strongly Accept': 18, 'Accept': 30, 'Neutral': 15, 'Reject': 8, 'Strongly Reject': 2 },
        },
        emotion: {
          segments: [
            { timestamp: '00:05:23', speaker: 'P3', text: 'When the vehicle just stopped without any signal, I felt really confused.', emotion: 'Confusion', confidence: 0.87 },
            { timestamp: '00:08:45', speaker: 'P7', text: 'The projection on the ground made me feel much more confident crossing.', emotion: 'Confidence', confidence: 0.92 },
            { timestamp: '00:12:10', speaker: 'P12', text: 'I am worried about what happens when it rains and the projection is not visible.', emotion: 'Anxiety', confidence: 0.78 },
            { timestamp: '00:15:33', speaker: 'P5', text: 'This is actually quite exciting, like the future is here!', emotion: 'Excitement', confidence: 0.85 },
            { timestamp: '00:19:02', speaker: 'P9', text: 'As a cyclist, I need to know if the car sees me. The light pattern helped.', emotion: 'Relief', confidence: 0.81 },
            { timestamp: '00:22:45', speaker: 'P15', text: 'The sound was too loud and startled me. It should be gentler.', emotion: 'Discomfort', confidence: 0.74 },
            { timestamp: '00:26:18', speaker: 'P2', text: 'I trust this system more than a human driver because it is predictable.', emotion: 'Trust', confidence: 0.89 },
            { timestamp: '00:30:05', speaker: 'P11', text: 'Color coding is great but what about people who cannot see colors?', emotion: 'Concern', confidence: 0.76 },
          ],
          overallSentiment: 0.62,
        },
        ehmiMapping: {
          mappings: [
            { needId: 'N01', needDescription: 'Know when AV is yielding', solutionId: 'S01', solutionDescription: 'Ground projection — zebra pattern', relevance: 0.92 },
            { needId: 'N01', needDescription: 'Know when AV is yielding', solutionId: 'S02', solutionDescription: 'Front panel — pulsing amber strip', relevance: 0.78 },
            { needId: 'N02', needDescription: 'Confirm AV sees cyclist', solutionId: 'S03', solutionDescription: 'Side mirror — cyan glow', relevance: 0.88 },
            { needId: 'N02', needDescription: 'Confirm AV sees cyclist', solutionId: 'S04', solutionDescription: 'Audio ping — directional', relevance: 0.65 },
            { needId: 'N03', needDescription: 'Understand AV is stopping', solutionId: 'S05', solutionDescription: 'Brake light — extended pattern', relevance: 0.95 },
            { needId: 'N03', needDescription: 'Understand AV is stopping', solutionId: 'S06', solutionDescription: 'Roof display — STOP text', relevance: 0.82 },
            { needId: 'N04', needDescription: 'Recognize AV in rain/fog', solutionId: 'S07', solutionDescription: 'High-intensity LED array', relevance: 0.71 },
            { needId: 'N05', needDescription: 'Know AV destination/path', solutionId: 'S08', solutionDescription: 'Directional arrow projection', relevance: 0.85 },
          ],
        },
      };
      save(projects);

      // Simulate completion after 2s
      setTimeout(() => {
        const proj = projects.find((x) => x.projectId === analyzeMatch[1]);
        if (!proj) return;
        proj.steps[7] = { status: 'completed', completedAt: new Date().toISOString() };
        proj.steps[8] = { status: 'completed', completedAt: new Date().toISOString() };
        proj.steps[9] = { status: 'awaiting_input' };
        proj.workflowStep = 9;
        proj.updatedAt = new Date().toISOString();
        save(projects);
      }, 2000);

      return mkRes(p);
    }

    // POST /api/projects/:id/insights
    const insightsMatch = url.match(/\/api\/projects\/(proj-[^/]+)\/insights$/);
    if (insightsMatch && method === 'POST') {
      const p = projects.find((p) => p.projectId === insightsMatch[1]);
      if (!p) return mkRes({ message: 'Not found' }, 404);
      const now = new Date().toISOString();
      p.designInsights = [
        { id: `di-${Date.now()}-1`, type: 'heatmap', title: 'Needs Heat Map', description: 'Cross-user-type need intensity matrix', data: { rows: ['Pedestrians', 'Cyclists', 'Drivers', 'Elderly'], cols: ['Yield Signal', 'Eye Contact', 'Path Intent', 'Stop Confirm', 'Rain Visibility'], values: [[0.92,0.45,0.78,0.88,0.62],[0.85,0.72,0.91,0.65,0.55],[0.38,0.28,0.82,0.75,0.42],[0.95,0.68,0.70,0.90,0.80]] }, createdAt: now },
        { id: `di-${Date.now()}-2`, type: 'stacked_chart', title: 'Grouped Stacking Chart', description: 'Preference distribution by user group', data: { categories: ['Light', 'Projection', 'Screen', 'Audio', 'Haptic'], groups: { Pedestrians: [35,42,15,5,3], Cyclists: [28,35,25,8,4], Drivers: [45,20,25,7,3], Elderly: [50,30,12,5,3] } }, createdAt: now },
        { id: `di-${Date.now()}-3`, type: 'matrix', title: 'Multi-User Requirement Matrix', description: 'Requirement coverage across user types', data: { needs: ['Clear yield signal','Eye contact replacement','Path intent display','Weather visibility','Accessibility support'], pedestrian: ['Must','Should','Must','Should','Must'], cyclist: ['Must','Must','Must','Should','Should'], driver: ['Should','Could','Must','Could','Should'], elderly: ['Must','Must','Should','Must','Must'] }, createdAt: now },
        { id: `di-${Date.now()}-4`, type: 'guideline', title: 'Design Guideline', description: 'Core principles for multi-stakeholder design', data: { principles: ['Always signal before action — anticipation beats reaction','Use redundant modalities — visual + auditory + haptic','Prioritize pedestrians in ambiguity — safety hierarchy','Design for worst-case visibility — fog, rain, glare','Keep color-blind accessible — pattern + position + luminance'] }, createdAt: now },
      ];
      p.steps[9] = { status: 'completed', completedAt: now };
      p.steps[10] = { status: 'awaiting_input' };
      p.workflowStep = 10;
      p.updatedAt = now;
      save(projects);
      return mkRes(p);
    }

    // POST /api/projects/:id/refine
    const refineMatch = url.match(/\/api\/projects\/(proj-[^/]+)\/refine$/);
    if (refineMatch && method === 'POST') {
      const p = projects.find((p) => p.projectId === refineMatch[1]);
      if (!p) return mkRes({ message: 'Not found' }, 404);
      const now = new Date().toISOString();
      p.designIssues = [
        { id: `iss-${Date.now()}-1`, severity: 'critical', description: 'No clear signal for yielding — pedestrians report uncertainty when AV slows without light pattern', affectedUsers: ['Pedestrians','Elderly'], suggestion: 'Add dedicated amber pulsing pattern during deceleration' },
        { id: `iss-${Date.now()}-2`, severity: 'major', description: 'Projection invisible in rain — participants in wet conditions could not see ground projection', affectedUsers: ['Cyclists','Pedestrians'], suggestion: 'Add high-intensity LED backup for adverse weather' },
        { id: `iss-${Date.now()}-3`, severity: 'major', description: 'Audio too startling — sudden beeps cause negative emotional response', affectedUsers: ['All users'], suggestion: 'Use gentle directional tone with gradual volume ramp' },
        { id: `iss-${Date.now()}-4`, severity: 'minor', description: 'Color-only coding excludes color-blind users', affectedUsers: ['Color-blind users'], suggestion: 'Combine color with pattern and positional encoding' },
        { id: `iss-${Date.now()}-5`, severity: 'minor', description: 'No feedback for visually impaired — screen-based eHMI completely inaccessible', affectedUsers: ['Visually impaired'], suggestion: 'Add haptic sidewalk indicators and directional audio cues' },
      ];
      p.generatedConcepts = [
        { id: `gc-${Date.now()}-1`, title: 'Halo Yield Ring', description: 'A glowing ring projected around the AV that pulses amber when yielding to pedestrians. Ring intensity increases as the vehicle slows.', prompt: 'A sleek autonomous vehicle surrounded by a soft amber halo ring projected on the ground. The ring gently pulses. Pedestrians are crossing calmly. Urban street scene, dusk lighting.', tags: ['Projection','Yield','Pedestrian'], score: 4.5 },
        { id: `gc-${Date.now()}-2`, title: 'Eye-Contact Display', description: 'Front panel displays animated eyes that look toward the pedestrian being acknowledged, replacing the human driver eye contact.', prompt: 'Front of an autonomous vehicle with a friendly animated eye display. The eyes are looking directly at a pedestrian at a crosswalk. Clean modern design, daytime urban setting.', tags: ['Display','Trust','Pedestrian'], score: 4.2 },
        { id: `gc-${Date.now()}-3`, title: 'Cyclist Guardian Beam', description: 'A cyan light beam projected alongside the AV that extends backward, creating a visible safe zone for cyclists.', prompt: 'Autonomous vehicle on a city street with a bright cyan light beam extending behind it along the bike lane. A cyclist rides confidently in the illuminated safe zone. Daytime.', tags: ['Light','Safety','Cyclist'], score: 4.0 },
        { id: `gc-${Date.now()}-4`, title: 'Directional Arrow Path', description: 'The AV projects a green arrow on the road ahead showing its intended path, helping other road users anticipate its movement.', prompt: 'Top-down view of an autonomous vehicle at an intersection projecting a glowing green arrow on the road showing its turning path. Clear road markings, modern city.', tags: ['Projection','Intent','All users'], score: 3.8 },
      ];
      p.steps[10] = { status: 'completed', completedAt: now };
      p.steps[11] = { status: 'awaiting_input' };
      p.workflowStep = 11;
      p.updatedAt = now;
      save(projects);
      return mkRes(p);
    }

    // POST /api/projects/:id/advance
    const advanceMatch = url.match(/\/api\/projects\/(proj-[^/]+)\/advance$/);
    if (advanceMatch && method === 'POST') {
      const p = projects.find((p) => p.projectId === advanceMatch[1]);
      if (!p) return mkRes({ message: 'Not found' }, 404);
      const current = p.workflowStep;
      p.steps[current] = { status: 'completed', completedAt: new Date().toISOString() };
      const next = current + 1;
      if (next <= 15) {
        p.workflowStep = next;
        p.steps[next] = { status: next === 5 || next === 2 || next === 11 || next === 14 ? 'awaiting_input' : 'in_progress', startedAt: new Date().toISOString() };
      }
      p.updatedAt = new Date().toISOString();
      save(projects);
      return mkRes(p);
    }

    // POST /api/projects/:id/reviews
    const reviewsMatch = url.match(/\/api\/projects\/(proj-[^/]+)\/reviews\/?$/);
    if (reviewsMatch && method === 'POST') {
      return mkRes({ id: `rf-${Date.now()}`, ...body, createdAt: new Date().toISOString() }, 201);
    }

    // POST /api/projects/:id/reviews/submit
    const submitMatch = url.match(/\/api\/projects\/(proj-[^/]+)\/reviews\/submit$/);
    if (submitMatch && method === 'POST') {
      const p = projects.find((p) => p.projectId === submitMatch[1]);
      if (p) {
        p.steps[11] = { status: 'completed', completedAt: new Date().toISOString() };
        p.steps[12] = { status: 'in_progress', startedAt: new Date().toISOString() };
        p.workflowStep = 12;
        p.updatedAt = new Date().toISOString();
        save(projects);
      }
      return mkRes({ ok: true });
    }

    // GET /api/meetings/:id
    const meetingMatch = url.match(/\/api\/meetings\/(mtg-[^/]+)$/);
    if (meetingMatch && method === 'GET') {
      const m = mockMeetings.find((m) => m.id === meetingMatch[1]);
      return m ? mkRes(m) : mkRes({ message: 'Not found' }, 404);
    }

    // Fallback
    return originalFetch(input, init);
  };
}
