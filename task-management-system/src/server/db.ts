import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'db.json');
const JWT_SECRET = process.env.JWT_SECRET || 'taskforge-super-secret-key-2026';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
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
  type: string; // 'create' | 'update' | 'delete' | 'comment' | 'archive' | 'unarchive' | 'duplicate'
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
  userId: string;
  notes: string;
  attachments?: string[];
  comments: TaskComment[];
  history: TaskActivity[];
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

interface DatabaseSchema {
  users: User[];
  tasks: Task[];
}

// Memory cache of DB state to make operations ultra-fast
let dbCache: DatabaseSchema = { users: [], tasks: [] };

function initDb() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    saveDb({ users: [], tasks: [] });
  } else {
    try {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      dbCache = JSON.parse(content);
      // Ensure arrays exist
      if (!dbCache.users) dbCache.users = [];
      if (!dbCache.tasks) dbCache.tasks = [];
    } catch (e) {
      console.error('Error reading database file, resetting to empty', e);
      saveDb({ users: [], tasks: [] });
    }
  }
}

function saveDb(data: DatabaseSchema) {
  try {
    dbCache = data;
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (e) {
    console.error('Failed to save database to disk', e);
  }
}

// Initialize database
initDb();

// Generate Random ID
export function generateId(): string {
  return Math.random().toString(36).substring(2, 11);
}

// USER API
export async function registerUser(name: string, email: string, password: string): Promise<User> {
  const normalizedEmail = email.toLowerCase().trim();
  const existingUser = dbCache.users.find(u => u.email === normalizedEmail);
  if (existingUser) {
    throw new Error('User already exists with this email');
  }

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  const newUser: User = {
    id: generateId(),
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  dbCache.users.push(newUser);
  saveDb(dbCache);
  return newUser;
}

export async function loginUser(email: string, password: string): Promise<{ user: User; token: string }> {
  const normalizedEmail = email.toLowerCase().trim();
  const user = dbCache.users.find(u => u.email === normalizedEmail);
  if (!user) {
    throw new Error('Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new Error('Invalid email or password');
  }

  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
  return { user, token };
}

export function getUserById(id: string): User | undefined {
  return dbCache.users.find(u => u.id === id);
}

export function verifyToken(token: string): { id: string; email: string } | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; email: string };
    return decoded;
  } catch (e) {
    return null;
  }
}

// TASKS API
export function getTasks(userId: string, options?: {
  search?: string;
  category?: string;
  priority?: string;
  status?: string;
  sortBy?: string;
  includeArchived?: boolean;
}): Task[] {
  let list = dbCache.tasks.filter(t => t.userId === userId);

  // Archive filtering: default exclude archived
  const includeArchived = options?.includeArchived ?? false;
  if (!includeArchived) {
    list = list.filter(t => !t.isArchived);
  }

  // Search filter (title, description, notes)
  if (options?.search) {
    const query = options.search.toLowerCase();
    list = list.filter(t =>
      t.title.toLowerCase().includes(query) ||
      t.description.toLowerCase().includes(query) ||
      t.notes.toLowerCase().includes(query)
    );
  }

  // Category filter
  if (options?.category && options.category !== 'All') {
    list = list.filter(t => t.category === options.category);
  }

  // Priority filter
  if (options?.priority && options.priority !== 'All') {
    list = list.filter(t => t.priority === options.priority);
  }

  // Status filter
  if (options?.status && options.status !== 'All') {
    list = list.filter(t => t.status === options.status);
  }

  // Sorting
  if (options?.sortBy) {
    const sortBy = options.sortBy;
    if (sortBy === 'dateDesc') {
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } else if (sortBy === 'dateAsc') {
      list.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    } else if (sortBy === 'alphabetical') {
      list.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'priority') {
      const priorityWeight = { 'Critical': 4, 'High': 3, 'Medium': 2, 'Low': 1 };
      list.sort((a, b) => (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0));
    } else if (sortBy === 'dueDate') {
      list.sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    }
  } else {
    // Default sorting: Newest first
    list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  return list;
}

export function getTaskById(id: string, userId: string): Task | undefined {
  return dbCache.tasks.find(t => t.id === id && t.userId === userId);
}

export function createTask(userId: string, userName: string, data: Omit<Task, 'id' | 'userId' | 'comments' | 'history' | 'isArchived' | 'createdAt' | 'updatedAt'>): Task {
  const id = generateId();
  const now = new Date().toISOString();

  const activity: TaskActivity = {
    id: generateId(),
    type: 'create',
    description: `Task created by ${userName}`,
    userId,
    userName,
    createdAt: now,
  };

  const newTask: Task = {
    ...data,
    id,
    userId,
    comments: [],
    history: [activity],
    isArchived: false,
    createdAt: now,
    updatedAt: now,
  };

  dbCache.tasks.push(newTask);
  saveDb(dbCache);
  return newTask;
}

export function updateTask(id: string, userId: string, userName: string, updates: Partial<Omit<Task, 'id' | 'userId' | 'createdAt' | 'history'>>): Task {
  const taskIndex = dbCache.tasks.findIndex(t => t.id === id && t.userId === userId);
  if (taskIndex === -1) {
    throw new Error('Task not found');
  }

  const existingTask = dbCache.tasks[taskIndex];
  const now = new Date().toISOString();
  const history: TaskActivity[] = [...existingTask.history];

  // Track changes to write to activity history
  const changedFields: string[] = [];
  if (updates.status && updates.status !== existingTask.status) {
    changedFields.push(`status changed from "${existingTask.status}" to "${updates.status}"`);
  }
  if (updates.priority && updates.priority !== existingTask.priority) {
    changedFields.push(`priority changed from "${existingTask.priority}" to "${updates.priority}"`);
  }
  if (updates.title && updates.title !== existingTask.title) {
    changedFields.push(`title updated`);
  }
  if (updates.dueDate && updates.dueDate !== existingTask.dueDate) {
    changedFields.push(`due date updated to ${updates.dueDate}`);
  }

  if (changedFields.length > 0) {
    history.push({
      id: generateId(),
      type: 'update',
      description: `Task updated by ${userName}: ${changedFields.join(', ')}`,
      userId,
      userName,
      createdAt: now,
    });
  }

  const updatedTask: Task = {
    ...existingTask,
    ...updates,
    history,
    updatedAt: now,
  };

  dbCache.tasks[taskIndex] = updatedTask;
  saveDb(dbCache);
  return updatedTask;
}

export function deleteTask(id: string, userId: string): boolean {
  const initialLength = dbCache.tasks.length;
  dbCache.tasks = dbCache.tasks.filter(t => !(t.id === id && t.userId === userId));
  const changed = dbCache.tasks.length !== initialLength;
  if (changed) {
    saveDb(dbCache);
  }
  return changed;
}

export function duplicateTask(id: string, userId: string, userName: string): Task {
  const original = dbCache.tasks.find(t => t.id === id && t.userId === userId);
  if (!original) {
    throw new Error('Task not found');
  }

  const now = new Date().toISOString();
  const newId = generateId();

  const activity: TaskActivity = {
    id: generateId(),
    type: 'duplicate',
    description: `Task duplicated from original (ID: ${original.id}) by ${userName}`,
    userId,
    userName,
    createdAt: now,
  };

  const duplicated: Task = {
    ...original,
    id: newId,
    title: `${original.title} (Duplicate)`,
    status: 'Pending', // reset status
    history: [activity],
    comments: [], // clear comments
    createdAt: now,
    updatedAt: now,
  };

  dbCache.tasks.push(duplicated);
  saveDb(dbCache);
  return duplicated;
}

export function toggleArchiveTask(id: string, userId: string, userName: string): Task {
  const taskIndex = dbCache.tasks.findIndex(t => t.id === id && t.userId === userId);
  if (taskIndex === -1) {
    throw new Error('Task not found');
  }

  const existingTask = dbCache.tasks[taskIndex];
  const now = new Date().toISOString();
  const nextArchived = !existingTask.isArchived;

  const activity: TaskActivity = {
    id: generateId(),
    type: nextArchived ? 'archive' : 'unarchive',
    description: `Task ${nextArchived ? 'archived' : 'unarchived'} by ${userName}`,
    userId,
    userName,
    createdAt: now,
  };

  const updatedTask: Task = {
    ...existingTask,
    isArchived: nextArchived,
    history: [...existingTask.history, activity],
    updatedAt: now,
  };

  dbCache.tasks[taskIndex] = updatedTask;
  saveDb(dbCache);
  return updatedTask;
}

export function addComment(id: string, userId: string, userName: string, text: string): Task {
  const taskIndex = dbCache.tasks.findIndex(t => t.id === id && t.userId === userId);
  if (taskIndex === -1) {
    throw new Error('Task not found');
  }

  const existingTask = dbCache.tasks[taskIndex];
  const now = new Date().toISOString();

  const newComment: TaskComment = {
    id: generateId(),
    text: text.trim(),
    userId,
    userName,
    createdAt: now,
  };

  const activity: TaskActivity = {
    id: generateId(),
    type: 'comment',
    description: `${userName} added a comment: "${text.substring(0, 30)}${text.length > 30 ? '...' : ''}"`,
    userId,
    userName,
    createdAt: now,
  };

  const updatedTask: Task = {
    ...existingTask,
    comments: [...existingTask.comments, newComment],
    history: [...existingTask.history, activity],
    updatedAt: now,
  };

  dbCache.tasks[taskIndex] = updatedTask;
  saveDb(dbCache);
  return updatedTask;
}
