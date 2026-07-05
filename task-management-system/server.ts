import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import {
  registerUser,
  loginUser,
  getUserById,
  verifyToken,
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  duplicateTask,
  toggleArchiveTask,
  addComment,
  Task
} from './src/server/db.ts';

// Extend Express Request interface to include user info
declare global {
  namespace Express {
    interface Request {
      userId?: string;
      userName?: string;
    }
  }
}

async function bootstrap() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize Gemini SDK with defensive API key validation
  let ai: GoogleGenAI | null = null;
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey && geminiKey !== 'MY_GEMINI_API_KEY') {
    try {
      ai = new GoogleGenAI({ apiKey: geminiKey });
      console.log('Gemini AI Client initialized successfully.');
    } catch (error) {
      console.error('Failed to initialize Gemini AI client:', error);
    }
  } else {
    console.log('Gemini API key is not configured. Running AI features in smart-fallback mode.');
  }

  // Authentication Middleware
  function authenticateToken(req: Request, res: Response, next: NextFunction) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      res.status(401).json({ error: 'Access token required' });
      return;
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      res.status(403).json({ error: 'Invalid or expired token' });
      return;
    }

    const user = getUserById(decoded.id);
    if (!user) {
      res.status(403).json({ error: 'User no longer exists' });
      return;
    }

    req.userId = user.id;
    req.userName = user.name;
    next();
  }

  // --- AUTH API ENDPOINTS ---

  app.post('/api/register', async (req: Request, res: Response) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      res.status(400).json({ error: 'All fields (name, email, password) are required.' });
      return;
    }

    try {
      const user = await registerUser(name, email, password);
      const loginResult = await loginUser(email, password);
      res.status(201).json({
        message: 'User registered successfully',
        user: { id: user.id, name: user.name, email: user.email },
        token: loginResult.token
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Registration failed' });
    }
  });

  app.post('/api/login', async (req: Request, res: Response) => {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    try {
      const { user, token } = await loginUser(email, password);
      res.status(200).json({
        message: 'Login successful',
        user: { id: user.id, name: user.name, email: user.email },
        token
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Login failed' });
    }
  });

  app.get('/api/profile', authenticateToken, (req: Request, res: Response) => {
    const user = getUserById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ id: user.id, name: user.name, email: user.email, createdAt: user.createdAt });
  });

  // --- TASKS API ENDPOINTS ---

  app.get('/api/tasks', authenticateToken, (req: Request, res: Response) => {
    const { search, category, priority, status, sortBy, includeArchived } = req.query;

    const tasks = getTasks(req.userId!, {
      search: search as string,
      category: category as string,
      priority: priority as string,
      status: status as string,
      sortBy: sortBy as string,
      includeArchived: includeArchived === 'true'
    });

    res.json(tasks);
  });

  app.get('/api/tasks/:id', authenticateToken, (req: Request, res: Response) => {
    const task = getTaskById(req.params.id, req.userId!);
    if (!task) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    res.json(task);
  });

  app.post('/api/tasks', authenticateToken, (req: Request, res: Response) => {
    const { title, description, category, priority, status, dueDate, notes } = req.body;

    if (!title) {
      res.status(400).json({ error: 'Task title is required' });
      return;
    }

    try {
      const newTask = createTask(req.userId!, req.userName!, {
        title,
        description: description || '',
        category: category || 'Work',
        priority: priority || 'Medium',
        status: status || 'Pending',
        dueDate: dueDate || '',
        notes: notes || '',
        attachments: []
      });
      res.status(201).json(newTask);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.put('/api/tasks/:id', authenticateToken, (req: Request, res: Response) => {
    try {
      const updatedTask = updateTask(req.params.id, req.userId!, req.userName!, req.body);
      res.json(updatedTask);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.delete('/api/tasks/:id', authenticateToken, (req: Request, res: Response) => {
    const success = deleteTask(req.params.id, req.userId!);
    if (!success) {
      res.status(404).json({ error: 'Task not found or access denied' });
      return;
    }
    res.json({ message: 'Task deleted successfully' });
  });

  app.post('/api/tasks/:id/comments', authenticateToken, (req: Request, res: Response) => {
    const { text } = req.body;
    if (!text || !text.trim()) {
      res.status(400).json({ error: 'Comment text is required' });
      return;
    }

    try {
      const updatedTask = addComment(req.params.id, req.userId!, req.userName!, text);
      res.json(updatedTask);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post('/api/tasks/:id/duplicate', authenticateToken, (req: Request, res: Response) => {
    try {
      const duplicated = duplicateTask(req.params.id, req.userId!, req.userName!);
      res.status(201).json(duplicated);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post('/api/tasks/:id/archive', authenticateToken, (req: Request, res: Response) => {
    try {
      const updated = toggleArchiveTask(req.params.id, req.userId!, req.userName!);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // --- AI-POWERED SUGGESTION ENGINE ENDPOINTS ---

  app.post('/api/ai/suggest', authenticateToken, async (req: Request, res: Response) => {
    // Retrieve user tasks to pass as context
    const tasks = getTasks(req.userId!, { includeArchived: true });

    // Intelligent local fallbacks in case AI is not initialized or fails
    const localFallbackSuggestions = [
      {
        title: 'Review weekly workspace achievements',
        description: 'You completed multiple tasks recently. Take 15 minutes to organize and document your key outcomes.',
        category: 'Work' as const,
        priority: 'Medium' as const,
        dueDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
        notes: 'Est. duration: 15 mins. Helps maintain clear weekly progress notes.'
      },
      {
        title: 'Plan upcoming study sprints',
        description: 'Prepare your next milestone items. Breaking down larger items reduces critical last-minute stress.',
        category: 'Study' as const,
        priority: 'High' as const,
        dueDate: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
        notes: 'Est. duration: 30 mins. Focus on main exam concepts and project roadmaps.'
      },
      {
        title: 'Mindful health check & walk',
        description: 'Long work blocks detected. Taking a quick active break keeps your energy high and prevents burnout.',
        category: 'Health' as const,
        priority: 'Low' as const,
        dueDate: new Date().toISOString().split('T')[0],
        notes: 'Est. duration: 20 mins. Stretch and step away from your monitor.'
      }
    ];

    const localFallbackTip = tasks.length === 0
      ? 'Welcome! Populate your workspace with active tasks to receive deep data audits and personalized workspace suggestions.'
      : `Data audit: You have ${tasks.filter(t => t.status !== 'Completed').length} active tasks and ${tasks.filter(t => t.status === 'Completed').length} completed tasks. Try scheduling high priority items earlier in the morning for optimal focus.`;

    if (!ai) {
      res.json({
        suggestions: localFallbackSuggestions,
        optimizationTip: localFallbackTip,
        isRealAI: false
      });
      return;
    }

    try {
      const taskContext = tasks.map(t => ({
        title: t.title,
        description: t.description,
        category: t.category,
        priority: t.priority,
        status: t.status,
        dueDate: t.dueDate,
        createdAt: t.createdAt
      }));

      const prompt = `You are an elite, highly professional AI Productivity Coach and Work Planner integrated into a task manager.
Analyze the user's workspace profile and current task list:
${JSON.stringify(taskContext, null, 2)}

Provide exactly 3 highly customized, context-aware, and actionable task recommendations that the user should create next. Base them on gaps, upcoming deadlines, completed task types, or priority overload in their list.
Also, provide a single, highly tailored "Optimization Tip" coaching statement (around 2-3 sentences) evaluating their productivity patterns (e.g., balance of priorities, category distribution, or scheduling suggestions).

Return your response STRICTLY as a valid JSON object matching this TypeScript format. Do not include markdown code block formatting (like \`\`\`json) or any preambles. Just return the JSON structure:
{
  "suggestions": [
    {
      "title": "Clear actionable title",
      "description": "Specific reasoning why this is recommended based on their tasks.",
      "category": "Personal" | "Work" | "College" | "Study" | "Shopping" | "Health" | "Others",
      "priority": "Low" | "Medium" | "High" | "Critical",
      "dueDate": "YYYY-MM-DD or empty string",
      "notes": "Est. duration: X mins. High-level action step."
    }
  ],
  "optimizationTip": "Direct, empathetic, highly personalized coaching tip based on their exact list patterns."
}`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      const responseText = response.text || '';
      
      // Attempt parsing JSON cleanly
      let cleanJson = responseText.trim();
      if (cleanJson.startsWith('```')) {
        cleanJson = cleanJson.replace(/^```json\s*/, '').replace(/```$/, '').trim();
      }
      
      try {
        const parsed = JSON.parse(cleanJson);
        if (parsed && Array.isArray(parsed.suggestions) && typeof parsed.optimizationTip === 'string') {
          res.json({
            suggestions: parsed.suggestions,
            optimizationTip: parsed.optimizationTip,
            isRealAI: true
          });
          return;
        }
      } catch (parseErr) {
        console.warn('Failed to parse Gemini JSON directly, attempting regex extraction:', parseErr);
        // Fallback regex extraction
        const jsonMatch = cleanJson.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (parsed && Array.isArray(parsed.suggestions)) {
            res.json({
              suggestions: parsed.suggestions,
              optimizationTip: parsed.optimizationTip || localFallbackTip,
              isRealAI: true
            });
            return;
          }
        }
      }

      // Default to fallback if parsed structure is invalid
      res.json({
        suggestions: localFallbackSuggestions,
        optimizationTip: localFallbackTip,
        isRealAI: false
      });
    } catch (error) {
      console.error('Error generating AI suggestions via Gemini:', error);
      res.json({
        suggestions: localFallbackSuggestions,
        optimizationTip: localFallbackTip,
        isRealAI: false,
        error: 'Gemini request encountered an issue. Loaded premium workspace fallbacks.'
      });
    }
  });

  app.post('/api/ai/analyze-task', authenticateToken, async (req: Request, res: Response) => {
    const { description } = req.body;
    if (!description || !description.trim()) {
      res.status(400).json({ error: 'Task description text is required' });
      return;
    }

    // Smart natural language fallback matching keywords
    const lowerDesc = description.toLowerCase();
    let defaultCategory: 'Personal' | 'Work' | 'College' | 'Study' | 'Shopping' | 'Health' | 'Others' = 'Work';
    let defaultPriority: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';
    let defaultDuration = 45;
    let defaultTitle = description.split('\n')[0].substring(0, 50);

    if (lowerDesc.includes('buy') || lowerDesc.includes('shop') || lowerDesc.includes('store') || lowerDesc.includes('grocer')) {
      defaultCategory = 'Shopping';
      defaultPriority = 'Low';
      defaultDuration = 30;
    } else if (lowerDesc.includes('exam') || lowerDesc.includes('study') || lowerDesc.includes('class') || lowerDesc.includes('homework') || lowerDesc.includes('read')) {
      defaultCategory = 'Study';
      defaultPriority = 'High';
      defaultDuration = 90;
    } else if (lowerDesc.includes('college') || lowerDesc.includes('university') || lowerDesc.includes('assignment') || lowerDesc.includes('professor')) {
      defaultCategory = 'College';
      defaultPriority = 'High';
      defaultDuration = 120;
    } else if (lowerDesc.includes('workout') || lowerDesc.includes('gym') || lowerDesc.includes('doctor') || lowerDesc.includes('run') || lowerDesc.includes('meditat')) {
      defaultCategory = 'Health';
      defaultPriority = 'Medium';
      defaultDuration = 60;
    } else if (lowerDesc.includes('urgent') || lowerDesc.includes('asap') || lowerDesc.includes('fire') || lowerDesc.includes('immediately')) {
      defaultPriority = 'Critical';
    } else if (lowerDesc.includes('later') || lowerDesc.includes('whenever') || lowerDesc.includes('someday')) {
      defaultPriority = 'Low';
    }

    const fallbackResult = {
      category: defaultCategory,
      priority: defaultPriority,
      estimatedDuration: defaultDuration,
      suggestedTitle: defaultTitle,
      actionStep: 'Begin with a highly focused 25-minute Pomodoro session.',
      isRealAI: false
    };

    if (!ai) {
      res.json(fallbackResult);
      return;
    }

    try {
      const prompt = `You are an AI task parsing agent. Extract task metadata from this description:
"${description}"

Provide:
1. An elegant suggested short title.
2. The most logical category out of: "Personal" | "Work" | "College" | "Study" | "Shopping" | "Health" | "Others".
3. The most logical priority out of: "Low" | "Medium" | "High" | "Critical".
4. Estimated duration in minutes (as an integer).
5. A highly practical, 1-sentence recommended action step to kick off this task.

Return strictly a valid JSON object matching this structure:
{
  "category": "categoryName",
  "priority": "priorityName",
  "estimatedDuration": 60,
  "suggestedTitle": "Title",
  "actionStep": "Action advice."
}`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      let cleanJson = (response.text || '').trim();
      if (cleanJson.startsWith('```')) {
        cleanJson = cleanJson.replace(/^```json\s*/, '').replace(/```$/, '').trim();
      }

      try {
        const parsed = JSON.parse(cleanJson);
        res.json({
          category: parsed.category || defaultCategory,
          priority: parsed.priority || defaultPriority,
          estimatedDuration: parsed.estimatedDuration || defaultDuration,
          suggestedTitle: parsed.suggestedTitle || defaultTitle,
          actionStep: parsed.actionStep || 'Draft an immediate physical outline.',
          isRealAI: true
        });
      } catch (e) {
        const jsonMatch = cleanJson.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          res.json({
            category: parsed.category || defaultCategory,
            priority: parsed.priority || defaultPriority,
            estimatedDuration: parsed.estimatedDuration || defaultDuration,
            suggestedTitle: parsed.suggestedTitle || defaultTitle,
            actionStep: parsed.actionStep || 'Draft an immediate physical outline.',
            isRealAI: true
          });
        } else {
          res.json(fallbackResult);
        }
      }
    } catch (err) {
      console.error('Error analyzing task description:', err);
      res.json(fallbackResult);
    }
  });

  // --- CLIENT / STATIC WEB HANDLER ---

  // Serve Vite SPA in development, static files in production
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    // Let Vite handle it dynamically
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    // Production files are pre-built into /dist
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server started successfully on port ${PORT}`);
    console.log(`Environment: ${isProd ? 'Production' : 'Development'}`);
  });
}

bootstrap();
