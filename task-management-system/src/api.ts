const API_BASE = '/api';

function getHeaders(): HeadersInit {
  const token = localStorage.getItem('task_jwt_token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export async function request<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      ...getHeaders(),
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Request failed with status ${response.status}`);
  }

  return response.json();
}

export interface TaskComment {
  id: string;
  text: string;
  userId: string;
  userName: string;
  createdAt: string;
}

export interface TaskActivity {
  id: string;
  type: string;
  description: string;
  userId: string;
  userName: string;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  category: 'Personal' | 'Work' | 'College' | 'Study' | 'Shopping' | 'Health' | 'Others';
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Pending' | 'In Progress' | 'Completed' | 'Cancelled';
  dueDate: string;
  notes: string;
  attachments?: string[];
  comments: TaskComment[];
  history: TaskActivity[];
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface AISuggestionsResponse {
  suggestions: {
    title: string;
    description: string;
    category: Task['category'];
    priority: Task['priority'];
    dueDate: string;
    notes: string;
  }[];
  optimizationTip: string;
  isRealAI: boolean;
  error?: string;
}

export interface AIAnalyzeResponse {
  category: Task['category'];
  priority: Task['priority'];
  estimatedDuration: number;
  suggestedTitle: string;
  actionStep: string;
  isRealAI: boolean;
}
