export type TaskStatus = 'To Do' | 'In Progress' | 'In Review' | 'Done' | 'Blocked';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type VerificationStatus = 'Planned' | 'Ongoing' | 'Done' | 'Blocked' | 'Cancelled';

export type NavTab =
  | 'tasks'
  | 'gantt'
  | 'projects'
  | 'samples'
  | 'weekwh'
  | 'verification'
  | 'persons'
  | 'statistics'
  | 'notes'
  | 'settings';

export interface CustomColumn {
  id: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'select';
  options?: string[];
}

export interface SubtaskItem {
  title: string;
  done: boolean;
  due?: string;
  assignee?: string;
}

export interface TaskUpdateEntry {
  ts: number;
  date: string;
  text: string;
}

export interface DueHistoryEntry {
  ts: number;
  date: string;
  oldDueDate?: string;
  newDueDate: string;
  issue: string;
}

export interface PriorityHistoryEntry {
  ts: number;
  date: string;
  oldPriority: string;
  newPriority: string;
}

export interface TaskItem {
  id: number;
  title: string;
  desc?: string;
  project: string;
  assignee: string;
  followWith?: string;
  team?: string;
  category?: string;
  status: TaskStatus;
  priority: TaskPriority;
  startDate?: string;
  dueDate?: string;
  progress: number;
  estimatedHours?: number;
  loggedHours?: number;
  notes?: string;
  deps?: number[];
  task3DEXP?: string;
  projectType?: string;
  product?: string;
  projectPhase?: string;
  needsDocs?: boolean;
  docCount?: number;
  docsSubmitted?: number;
  subtasks?: SubtaskItem[];
  updates?: TaskUpdateEntry[];
  followupHistory?: DueHistoryEntry[];
  priorityHistory?: PriorityHistoryEntry[];
  lastModified?: string | number;
  customData?: Record<string, string | number>;
}

export interface ProjectVersionEntry {
  version: string;
  date: string;
  message: string;
  hash?: string;
  files: string[];
}

export interface ProjectItem {
  id: number;
  name: string;
  startDate?: string;
  endDate?: string;
  objectives?: string;
  kpis?: string;
  pic?: string;
  project3DEXP?: string;
  stage?: string;
  type?: string;
  platform?: string;
  priority?: TaskPriority | string;
  // Local offline folder, program & Git version control
  folderPath?: string;
  programName?: string;
  programPath?: string;
  trackedFiles?: string[];
  currentVersion?: string;
  versionHistory?: ProjectVersionEntry[];
}

export interface SampleTeamDelivery {
  name: string;
  received: boolean;
  receiveDate?: string;
  qtyDelivered?: number;
}

export interface SampleLotItem {
  id: number;
  project: string;
  phase?: string;
  lotNumber: string;
  labelPrefix?: string;
  requestingTeam?: string;
  pic?: string;
  qty?: string | number;
  dateProd?: string;
  dateDelivery?: string;
  price?: string | number;
  costBearer?: string;
  purpose?: string;
  notes?: string;
  teams: SampleTeamDelivery[];
  createdAt?: string;
  updatedAt?: string;
}

export interface VerificationItem {
  id: number;
  title: string;
  project: string;
  assignee?: string;
  status: VerificationStatus;
  startDate?: string;
  endDate?: string;
  testType?: string;
  lab?: string;
  result?: string;
  notes?: string;
}

export interface QuickNoteItem {
  id: number;
  text: string;
  ts: number;
}

export interface ReminderItem {
  id: number;
  text: string;
  date?: string;
  done: boolean;
  ts: number;
}

export interface ProgramPreset {
  name: string;
  executablePath?: string;
}

export interface AppSettings {
  categories: string[];
  products: string[];
  projectTypes: string[];
  projectPhases: string[];
  teams: string[];
  persons: string[];
  itemColors: Record<string, string>;
  programs?: ProgramPreset[];
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  categories: ['Motor Design', 'Motor Simulation', 'Testing', 'Documentation', 'Procurement', 'Review'],
  products: ['STAND FAN', 'BOX FAN', 'CEILING FAN', 'EXHAUST FAN', 'WASHING MACHINE', 'BLDC / PMSM'],
  projectTypes: ['New Development', 'Cost Reduction', 'Benchmark', 'Localization', 'Others'],
  projectPhases: ['Concept', 'ES', 'PP', 'MP', 'Deployment'],
  teams: ['SHA TEAM', 'Motor R&D', 'Testing Lab', 'Quality', 'Production'],
  persons: ['Ahmed Elsayed', 'Mohamed Tarek'],
  programs: [
    { name: 'ANSYS Maxwell', executablePath: '' },
    { name: 'SolidWorks', executablePath: '' },
    { name: '3DEXPERIENCE', executablePath: '' },
    { name: 'MATLAB', executablePath: '' },
    { name: 'AutoCAD', executablePath: '' },
    { name: 'Altium Designer', executablePath: '' },
    { name: 'VS Code', executablePath: '' },
    { name: 'Microsoft Excel', executablePath: '' },
  ],
  itemColors: {
    'Motor Design': '#2563eb',
    'Motor Simulation': '#7c3aed',
    Testing: '#059669',
    Documentation: '#d97706',
    Procurement: '#db2777',
    Review: '#0891b2',
    'SHA TEAM': '#4f46e5',
    'Motor R&D': '#0284c7',
    'Testing Lab': '#16a34a',
  },
};

export interface BackupPayload {
  version: string;
  exportDate: string;
  tasks: TaskItem[];
  projects: ProjectItem[];
  sampleLots: SampleLotItem[];
  vfItems: VerificationItem[];
  whWorkdays: number[];
  customCols: CustomColumn[];
  notesList?: QuickNoteItem[];
  remindersList?: ReminderItem[];
  appSettings?: AppSettings;
}

export interface GitHubConfig {
  username: string;
  repo: string;
  token: string;
  branch?: string;
  filepath: string;
  autoSync?: boolean;
}

export interface AppNotification {
  id: string;
  severity: 'danger' | 'warning' | 'info';
  title: string;
  detail: string;
  tab: NavTab;
  targetId?: number;
}

export const TASK_STATUSES: TaskStatus[] = [
  'To Do',
  'In Progress',
  'In Review',
  'Done',
  'Blocked',
];

export const TASK_PRIORITIES: TaskPriority[] = ['Low', 'Medium', 'High', 'Critical'];

export const VF_STATUSES: VerificationStatus[] = [
  'Planned',
  'Ongoing',
  'Done',
  'Blocked',
  'Cancelled',
];

export const STATUS_COLORS: Record<TaskStatus, string> = {
  'To Do': '#64748b',
  'In Progress': '#f59e0b',
  'In Review': '#6366f1',
  Done: '#10b981',
  Blocked: '#ef4444',
};

export const PRIORITY_COLORS: Record<TaskPriority, string> = {
  Low: '#64748b',
  Medium: '#3b82f6',
  High: '#f97316',
  Critical: '#ef4444',
};
