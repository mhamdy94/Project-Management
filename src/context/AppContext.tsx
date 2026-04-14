import React, { createContext, useContext, useReducer, useEffect, useCallback, useMemo, ReactNode } from 'react';
import { TeamMember, Project, Task, UtilizationData, ActivityLog, ProjectNote, Evaluation, EvaluationSummary, Milestone } from '../types';
import { seedData, seedMilestones } from '../data/seedData';
import { generateId } from '../utils/helpers';
import { projectsApi, tasksApi, teamApi, activitiesApi, notesApi, evaluationsApi, milestonesApi } from '../services/api';

interface AppState {
  teamMembers: TeamMember[];
  projects: Project[];
  tasks: Task[];
  milestones: Milestone[];
  activityLogs: ActivityLog[];
  projectNotes: ProjectNote[];
  evaluations: Evaluation[];
  evaluationSummaries: EvaluationSummary[];
  loading: boolean;
  initialized: boolean;
}

type Action =
  | { type: 'SET_STATE'; payload: Partial<AppState> }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'ADD_TEAM_MEMBER'; payload: TeamMember }
  | { type: 'UPDATE_TEAM_MEMBER'; payload: TeamMember }
  | { type: 'DELETE_TEAM_MEMBER'; payload: string }
  | { type: 'ADD_PROJECT'; payload: Project }
  | { type: 'UPDATE_PROJECT'; payload: Project }
  | { type: 'DELETE_PROJECT'; payload: string }
  | { type: 'ADD_TASK'; payload: Task }
  | { type: 'UPDATE_TASK'; payload: Task }
  | { type: 'DELETE_TASK'; payload: string }
  | { type: 'ADD_ACTIVITY'; payload: ActivityLog }
  | { type: 'ADD_NOTE'; payload: ProjectNote }
  | { type: 'DELETE_NOTE'; payload: string }
  | { type: 'ADD_EVALUATION'; payload: Evaluation }
  | { type: 'DELETE_EVALUATION'; payload: string }
  | { type: 'SET_EVALUATION_SUMMARIES'; payload: EvaluationSummary[] }
  | { type: 'ADD_MILESTONE'; payload: Milestone }
  | { type: 'UPDATE_MILESTONE'; payload: Milestone }
  | { type: 'DELETE_MILESTONE'; payload: string }
  | { type: 'TOGGLE_MILESTONE'; payload: { milestone: Milestone; updatedProject: Project } };

interface AppContextType {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  getProjectById: (id: string) => Project | undefined;
  getTasksByProject: (projectId: string) => Task[];
  getTasksByMember: (memberId: string) => Task[];
  getMemberById: (id: string) => TeamMember | undefined;
  getUtilizationData: () => UtilizationData[];
  getMemberUtilization: (memberId: string) => UtilizationData | null;
  getActivitiesByProject: (projectId: string) => ActivityLog[];
  getNotesByProject: (projectId: string) => ProjectNote[];
  addActivity: (projectId: string, type: ActivityLog['type'], message: string) => void;
  getEvaluationsByMember: (memberId: string) => Evaluation[];
  getEvaluationSummary: (memberId: string) => EvaluationSummary | undefined;
  refreshData: () => Promise<void>;
  apiAddTeamMember: (member: Omit<TeamMember, 'id'> & { id?: string }) => Promise<void>;
  apiUpdateTeamMember: (member: TeamMember) => Promise<void>;
  apiDeleteTeamMember: (id: string) => Promise<void>;
  apiAddProject: (project: Omit<Project, 'id' | 'createdAt'> & { id?: string; createdAt?: string }) => Promise<void>;
  apiUpdateProject: (project: Project) => Promise<void>;
  apiDeleteProject: (id: string) => Promise<void>;
  apiAddTask: (task: Omit<Task, 'id' | 'createdAt'> & { id?: string; createdAt?: string }) => Promise<void>;
  apiUpdateTask: (task: Task) => Promise<void>;
  apiDeleteTask: (id: string) => Promise<void>;
  apiAddEvaluation: (data: Omit<Evaluation, 'id' | 'createdAt' | 'overallRating'>) => Promise<void>;
  apiDeleteEvaluation: (id: string) => Promise<void>;
  apiAddNote: (data: { projectId: string; content: string; authorName: string }) => Promise<void>;
  apiDeleteNote: (id: string) => Promise<void>;
  getMilestonesByProject: (projectId: string) => Milestone[];
  apiAddMilestone: (data: Omit<Milestone, 'id' | 'createdAt'>) => Promise<void>;
  apiUpdateMilestone: (milestone: Milestone) => Promise<void>;
  apiDeleteMilestone: (id: string) => Promise<void>;
  apiToggleMilestone: (milestoneId: string) => Promise<void>;
}

const STORAGE_KEY = 'ptm-app-data';

function loadState(): AppState {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return { ...parsed, milestones: parsed.milestones || seedMilestones, evaluations: parsed.evaluations || [], evaluationSummaries: parsed.evaluationSummaries || [], loading: false, initialized: false };
    }
  } catch {
    // ignore
  }
  return {
    teamMembers: seedData.teamMembers,
    projects: seedData.projects,
    tasks: seedData.tasks,
    milestones: seedMilestones,
    activityLogs: [],
    projectNotes: [],
    evaluations: [],
    evaluationSummaries: [],
    loading: false,
    initialized: false,
  };
}

function saveState(state: AppState) {
  const { loading: _l, initialized: _i, ...toSave } = state;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
}

function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_STATE':
      return { ...state, ...action.payload };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'ADD_TEAM_MEMBER':
      return { ...state, teamMembers: [...state.teamMembers, action.payload] };
    case 'UPDATE_TEAM_MEMBER':
      return {
        ...state,
        teamMembers: state.teamMembers.map((m) =>
          m.id === action.payload.id ? action.payload : m
        ),
      };
    case 'DELETE_TEAM_MEMBER':
      return {
        ...state,
        teamMembers: state.teamMembers.filter((m) => m.id !== action.payload),
        tasks: state.tasks.map((t) =>
          t.assigneeId === action.payload ? { ...t, assigneeId: null } : t
        ),
        projects: state.projects.map((p) => ({
          ...p,
          teamMemberIds: p.teamMemberIds.filter((id) => id !== action.payload),
        })),
      };
    case 'ADD_PROJECT':
      return { ...state, projects: [...state.projects, action.payload] };
    case 'UPDATE_PROJECT':
      return {
        ...state,
        projects: state.projects.map((p) =>
          p.id === action.payload.id ? action.payload : p
        ),
      };
    case 'DELETE_PROJECT':
      return {
        ...state,
        projects: state.projects.filter((p) => p.id !== action.payload),
        tasks: state.tasks.filter((t) => t.projectId !== action.payload),
      };
    case 'ADD_TASK':
      return { ...state, tasks: [...state.tasks, action.payload] };
    case 'UPDATE_TASK':
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.payload.id ? action.payload : t
        ),
      };
    case 'DELETE_TASK':
      return {
        ...state,
        tasks: state.tasks.filter((t) => t.id !== action.payload),
      };
    case 'ADD_ACTIVITY':
      return {
        ...state,
        activityLogs: [action.payload, ...state.activityLogs],
      };
    case 'ADD_NOTE':
      return {
        ...state,
        projectNotes: [action.payload, ...state.projectNotes],
      };
    case 'DELETE_NOTE':
      return {
        ...state,
        projectNotes: state.projectNotes.filter((n) => n.id !== action.payload),
      };
    case 'ADD_EVALUATION':
      return {
        ...state,
        evaluations: [action.payload, ...state.evaluations],
      };
    case 'DELETE_EVALUATION':
      return {
        ...state,
        evaluations: state.evaluations.filter((e) => e.id !== action.payload),
      };
    case 'SET_EVALUATION_SUMMARIES':
      return { ...state, evaluationSummaries: action.payload };
    case 'ADD_MILESTONE':
      return { ...state, milestones: [...state.milestones, action.payload] };
    case 'UPDATE_MILESTONE':
      return {
        ...state,
        milestones: state.milestones.map((m) =>
          m.id === action.payload.id ? action.payload : m
        ),
      };
    case 'DELETE_MILESTONE':
      return {
        ...state,
        milestones: state.milestones.filter((m) => m.id !== action.payload),
      };
    case 'TOGGLE_MILESTONE':
      return {
        ...state,
        milestones: state.milestones.map((m) =>
          m.id === action.payload.milestone.id ? action.payload.milestone : m
        ),
        projects: state.projects.map((p) =>
          p.id === action.payload.updatedProject.id ? action.payload.updatedProject : p
        ),
      };
    default:
      return state;
  }
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, undefined, loadState);

  const refreshData = useCallback(async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const [projects, tasks, teamMembers, evaluations, evalSummaries, activities, notes, milestones] = await Promise.all([
        projectsApi.getAll(),
        tasksApi.getAll(),
        teamApi.getAll(),
        evaluationsApi.getAll(),
        evaluationsApi.getSummary(),
        activitiesApi.getAll(),
        notesApi.getAll(),
        milestonesApi.getAll(),
      ]);
      dispatch({
        type: 'SET_STATE',
        payload: {
          projects,
          tasks,
          teamMembers,
          evaluations,
          evaluationSummaries: evalSummaries,
          activityLogs: activities,
          projectNotes: notes,
          milestones,
          loading: false,
          initialized: true,
        },
      });
    } catch {
      dispatch({ type: 'SET_STATE', payload: { loading: false, initialized: true } });
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('ptm-token');
    if (token) {
      refreshData();
    } else {
      dispatch({ type: 'SET_STATE', payload: { initialized: true } });
    }
  }, [refreshData]);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const getProjectById = useCallback(
    (id: string) => state.projects.find((p) => p.id === id),
    [state.projects]
  );

  const getTasksByProject = useCallback(
    (projectId: string) => state.tasks.filter((t) => t.projectId === projectId),
    [state.tasks]
  );

  const getTasksByMember = useCallback(
    (memberId: string) => state.tasks.filter((t) => t.assigneeId === memberId),
    [state.tasks]
  );

  const getMemberById = useCallback(
    (id: string) => state.teamMembers.find((m) => m.id === id),
    [state.teamMembers]
  );

  const getUtilizationData = useCallback((): UtilizationData[] => {
    return state.teamMembers.map((member) => {
      const memberTasks = state.tasks.filter((t) => t.assigneeId === member.id);
      const allocatedHours = memberTasks.reduce((sum, t) => sum + t.estimatedHours, 0);
      const loggedHours = memberTasks.reduce((sum, t) => sum + t.loggedHours, 0);
      const maxHours = member.maxHoursPerWeek * 4;
      const availableHours = Math.max(0, maxHours - allocatedHours);
      const utilizationPercent = maxHours > 0
        ? Math.min(100, Math.round((allocatedHours / maxHours) * 100))
        : 0;

      const projectHours: Record<string, number> = {};
      memberTasks.forEach((task) => {
        projectHours[task.projectId] = (projectHours[task.projectId] || 0) + task.estimatedHours;
      });

      const projects = Object.entries(projectHours).map(([projectId, hours]) => ({
        projectId,
        projectName: state.projects.find((p) => p.id === projectId)?.name || 'Unknown',
        hours,
      }));

      return {
        memberId: member.id,
        memberName: member.name,
        allocatedHours,
        loggedHours,
        availableHours,
        maxHours,
        utilizationPercent,
        projects,
      };
    });
  }, [state.teamMembers, state.tasks, state.projects]);

  const getMemberUtilization = useCallback(
    (memberId: string): UtilizationData | null => {
      const allData = getUtilizationData();
      return allData.find((d) => d.memberId === memberId) || null;
    },
    [getUtilizationData]
  );

  const getActivitiesByProject = useCallback(
    (projectId: string) => (state.activityLogs || []).filter((a) => a.projectId === projectId),
    [state.activityLogs]
  );

  const getNotesByProject = useCallback(
    (projectId: string) => (state.projectNotes || []).filter((n) => n.projectId === projectId),
    [state.projectNotes]
  );

  const addActivity = useCallback(
    (projectId: string, type: ActivityLog['type'], message: string) => {
      const activity: ActivityLog = {
        id: `act-${generateId()}`,
        projectId,
        type,
        message,
        timestamp: new Date().toISOString(),
      };
      dispatch({ type: 'ADD_ACTIVITY', payload: activity });
      activitiesApi.create({ projectId, type, message }).catch(() => {});
    },
    []
  );

  const getEvaluationsByMember = useCallback(
    (memberId: string) => (state.evaluations || []).filter((e) => e.memberId === memberId),
    [state.evaluations]
  );

  const getEvaluationSummary = useCallback(
    (memberId: string) => (state.evaluationSummaries || []).find((s) => s.memberId === memberId),
    [state.evaluationSummaries]
  );

  const apiAddTeamMember = useCallback(async (member: Omit<TeamMember, 'id'> & { id?: string }) => {
    try {
      const created = await teamApi.create(member);
      dispatch({ type: 'ADD_TEAM_MEMBER', payload: created });
    } catch {
      const newMember: TeamMember = { id: `tm-${generateId()}`, ...member } as TeamMember;
      dispatch({ type: 'ADD_TEAM_MEMBER', payload: newMember });
    }
  }, []);

  const apiUpdateTeamMember = useCallback(async (member: TeamMember) => {
    dispatch({ type: 'UPDATE_TEAM_MEMBER', payload: member });
    try { await teamApi.update(member.id, member); } catch { /* local fallback */ }
  }, []);

  const apiDeleteTeamMember = useCallback(async (id: string) => {
    dispatch({ type: 'DELETE_TEAM_MEMBER', payload: id });
    try { await teamApi.delete(id); } catch { /* local fallback */ }
  }, []);

  const apiAddProject = useCallback(async (project: Omit<Project, 'id' | 'createdAt'> & { id?: string; createdAt?: string }) => {
    try {
      const created = await projectsApi.create(project);
      dispatch({ type: 'ADD_PROJECT', payload: created });
    } catch {
      const newProject = { id: `proj-${generateId()}`, createdAt: new Date().toISOString(), ...project } as Project;
      dispatch({ type: 'ADD_PROJECT', payload: newProject });
    }
  }, []);

  const apiUpdateProject = useCallback(async (project: Project) => {
    dispatch({ type: 'UPDATE_PROJECT', payload: project });
    try { await projectsApi.update(project.id, project); } catch { /* local fallback */ }
  }, []);

  const apiDeleteProject = useCallback(async (id: string) => {
    dispatch({ type: 'DELETE_PROJECT', payload: id });
    try { await projectsApi.delete(id); } catch { /* local fallback */ }
  }, []);

  const apiAddTask = useCallback(async (task: Omit<Task, 'id' | 'createdAt'> & { id?: string; createdAt?: string }) => {
    try {
      const created = await tasksApi.create(task);
      dispatch({ type: 'ADD_TASK', payload: created });
    } catch {
      const newTask = { id: `task-${generateId()}`, createdAt: new Date().toISOString(), ...task } as Task;
      dispatch({ type: 'ADD_TASK', payload: newTask });
    }
  }, []);

  const apiUpdateTask = useCallback(async (task: Task) => {
    dispatch({ type: 'UPDATE_TASK', payload: task });
    try { await tasksApi.update(task.id, task); } catch { /* local fallback */ }
  }, []);

  const apiDeleteTask = useCallback(async (id: string) => {
    dispatch({ type: 'DELETE_TASK', payload: id });
    try { await tasksApi.delete(id); } catch { /* local fallback */ }
  }, []);

  const apiAddEvaluation = useCallback(async (data: Omit<Evaluation, 'id' | 'createdAt' | 'overallRating'>) => {
    try {
      const created = await evaluationsApi.create(data);
      dispatch({ type: 'ADD_EVALUATION', payload: created });
      const summaries = await evaluationsApi.getSummary();
      dispatch({ type: 'SET_EVALUATION_SUMMARIES', payload: summaries });
    } catch {
      const overall = parseFloat(((data.quality + data.timeliness + data.collaboration + data.communication + data.initiative) / 5).toFixed(1));
      const evaluation: Evaluation = {
        id: `eval-${generateId()}`,
        ...data,
        overallRating: overall,
        createdAt: new Date().toISOString(),
      };
      dispatch({ type: 'ADD_EVALUATION', payload: evaluation });
    }
  }, []);

  const apiDeleteEvaluation = useCallback(async (id: string) => {
    dispatch({ type: 'DELETE_EVALUATION', payload: id });
    try {
      await evaluationsApi.delete(id);
      const summaries = await evaluationsApi.getSummary();
      dispatch({ type: 'SET_EVALUATION_SUMMARIES', payload: summaries });
    } catch { /* local fallback */ }
  }, []);

  const apiAddNote = useCallback(async (data: { projectId: string; content: string; authorName: string }) => {
    try {
      const created = await notesApi.create(data);
      dispatch({ type: 'ADD_NOTE', payload: created });
    } catch {
      const note: ProjectNote = {
        id: `note-${generateId()}`,
        ...data,
        createdAt: new Date().toISOString(),
      };
      dispatch({ type: 'ADD_NOTE', payload: note });
    }
  }, []);

  const apiDeleteNote = useCallback(async (id: string) => {
    dispatch({ type: 'DELETE_NOTE', payload: id });
    try { await notesApi.delete(id); } catch { /* local fallback */ }
  }, []);

  const getMilestonesByProject = useCallback(
    (projectId: string) => (state.milestones || []).filter((m) => m.projectId === projectId).sort((a, b) => a.order - b.order),
    [state.milestones]
  );

  const apiAddMilestone = useCallback(async (data: Omit<Milestone, 'id' | 'createdAt'>) => {
    try {
      const created = await milestonesApi.create(data);
      dispatch({ type: 'ADD_MILESTONE', payload: created });
    } catch {
      const newMilestone: Milestone = {
        id: `ms-${generateId()}`,
        ...data,
        createdAt: new Date().toISOString(),
      };
      dispatch({ type: 'ADD_MILESTONE', payload: newMilestone });
    }
  }, []);

  const apiUpdateMilestone = useCallback(async (milestone: Milestone) => {
    dispatch({ type: 'UPDATE_MILESTONE', payload: milestone });
    try { await milestonesApi.update(milestone.id, milestone); } catch { /* local fallback */ }
  }, []);

  const apiDeleteMilestone = useCallback(async (id: string) => {
    dispatch({ type: 'DELETE_MILESTONE', payload: id });
    try { await milestonesApi.delete(id); } catch { /* local fallback */ }
  }, []);

  const apiToggleMilestone = useCallback(async (milestoneId: string) => {
    const milestone = state.milestones.find((m) => m.id === milestoneId);
    if (!milestone) return;

    try {
      const result = await milestonesApi.toggle(milestoneId);
      dispatch({ type: 'UPDATE_MILESTONE', payload: result.milestone });
      const project = state.projects.find((p) => p.id === milestone.projectId);
      if (project) {
        dispatch({ type: 'UPDATE_PROJECT', payload: { ...project, progress: result.projectProgress } });
      }
    } catch {
      // Local fallback
      const toggled: Milestone = {
        ...milestone,
        completed: !milestone.completed,
        completedAt: !milestone.completed ? new Date().toISOString() : null,
      };
      const projectMilestones = state.milestones.map((m) =>
        m.id === milestoneId ? toggled : m
      ).filter((m) => m.projectId === milestone.projectId);
      const completedCount = projectMilestones.filter((m) => m.completed).length;
      const newProgress = projectMilestones.length > 0
        ? Math.round((completedCount / projectMilestones.length) * 100)
        : 0;
      const project = state.projects.find((p) => p.id === milestone.projectId);
      const updatedProject: Project = project
        ? { ...project, progress: newProgress }
        : ({ id: milestone.projectId } as Project);
      dispatch({ type: 'TOGGLE_MILESTONE', payload: { milestone: toggled, updatedProject } });
    }
  }, [state.milestones, state.projects]);

  const contextValue = useMemo<AppContextType>(
    () => ({
      state,
      dispatch,
      getProjectById,
      getTasksByProject,
      getTasksByMember,
      getMemberById,
      getUtilizationData,
      getMemberUtilization,
      getActivitiesByProject,
      getNotesByProject,
      addActivity,
      getEvaluationsByMember,
      getEvaluationSummary,
      refreshData,
      apiAddTeamMember,
      apiUpdateTeamMember,
      apiDeleteTeamMember,
      apiAddProject,
      apiUpdateProject,
      apiDeleteProject,
      apiAddTask,
      apiUpdateTask,
      apiDeleteTask,
      apiAddEvaluation,
      apiDeleteEvaluation,
      apiAddNote,
      apiDeleteNote,
      getMilestonesByProject,
      apiAddMilestone,
      apiUpdateMilestone,
      apiDeleteMilestone,
      apiToggleMilestone,
    }),
    [
      state,
      getProjectById,
      getTasksByProject,
      getTasksByMember,
      getMemberById,
      getUtilizationData,
      getMemberUtilization,
      getActivitiesByProject,
      getNotesByProject,
      addActivity,
      getEvaluationsByMember,
      getEvaluationSummary,
      refreshData,
      apiAddTeamMember,
      apiUpdateTeamMember,
      apiDeleteTeamMember,
      apiAddProject,
      apiUpdateProject,
      apiDeleteProject,
      apiAddTask,
      apiUpdateTask,
      apiDeleteTask,
      apiAddEvaluation,
      apiDeleteEvaluation,
      apiAddNote,
      apiDeleteNote,
      getMilestonesByProject,
      apiAddMilestone,
      apiUpdateMilestone,
      apiDeleteMilestone,
      apiToggleMilestone,
    ]
  );

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextType {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
}
