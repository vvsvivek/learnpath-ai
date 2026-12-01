// LearnPath AI — Unified Client API Service
import { API_BASE_URL } from '../config/apiConfig';

interface RequestOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: any;
  timeoutMs?: number;
}

let storedToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export const setAuthToken = (token: string | null) => {
  storedToken = token;
};

export const getAuthToken = () => storedToken;

export const setOnUnauthorizedHandler = (handler: (() => void) | null) => {
  unauthorizedHandler = handler;
};

async function request(endpoint: string, options: RequestOptions = {}): Promise<any> {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(options.headers || {}),
  };

  if (storedToken && !headers.Authorization) {
    headers.Authorization = `Bearer ${storedToken}`;
  }

  const timeoutMs =
    options.timeoutMs ??
    (endpoint.includes('/chat/') || endpoint.includes('/generate') || endpoint.includes('/course/select')
      ? 45000
      : 25000);

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : undefined;
  const timeoutId = controller ? setTimeout(() => controller.abort(), timeoutMs) : undefined;

  const config: RequestInit = {
    method: options.method || 'GET',
    headers,
    ...(controller ? { signal: controller.signal } : {}),
  };

  if (options.body) {
    config.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
  }

  try {
    const res = await fetch(url, config);
    const contentType = res.headers.get('content-type');
    const isJson = contentType && contentType.includes('application/json');
    const data = isJson ? await res.json() : await res.text();

    if (!res.ok) {
      if (res.status === 401 && headers.Authorization && !endpoint.startsWith('/api/auth/login') && !endpoint.startsWith('/api/auth/verify-otp')) {
        storedToken = null;
        if (unauthorizedHandler) {
          unauthorizedHandler();
        }
      }
      const errorMsg = (typeof data === 'object' && data?.error) || (typeof data === 'object' && data?.message) || `Request failed with status ${res.status}`;
      throw new Error(errorMsg);
    }
    return data;
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      const timeoutError = new Error('Server request timed out. The cloud backend may be waking up — please retry in a few seconds.');
      console.warn(`[API TIMEOUT] ${options.method || 'GET'} ${url}`);
      throw timeoutError;
    }
    console.warn(`[API ERROR] ${options.method || 'GET'} ${url} ->`, err.message);
    throw err;
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
}

export const api = {
  getAuthToken,
  setAuthToken,

  // 1. Authentication
  sendOtp: async (email: string, role?: string, mode?: string) => {
    try {
      return await request('/api/auth/send-otp', { method: 'POST', body: { email, role, mode } });
    } catch {
      // Fallback to legacy endpoint
      return await request('/api/main/auth/send-otp', { method: 'POST', body: { email, role, mode } });
    }
  },

  verifyOtp: async (email: string, otp: string, username?: string, password?: string, role?: string, mode?: string) => {
    try {
      const data = await request('/api/auth/verify-otp', {
        method: 'POST',
        body: { email, otp, username, password, role, mode },
      });
      if (data?.token) setAuthToken(data.token);
      return data;
    } catch {
      const data = await request('/api/main/auth', {
        method: 'POST',
        body: { email, otp, username, password, role, mode },
      });
      if (data?.token) setAuthToken(data.token);
      return data;
    }
  },

  login: async (email: string, password?: string) => {
    const data = await request('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    if (data?.token) setAuthToken(data.token);
    return data;
  },

  googleLogin: async (idToken: string) => {
    const data = await request('/api/auth/google', {
      method: 'POST',
      body: { idToken },
    });
    if (data?.token) setAuthToken(data.token);
    return data;
  },

  getCurrentUser: async (token?: string) => {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    return await request('/api/auth/me', { headers });
  },

  changePassword: async (newPassword: string, token?: string) => {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    return await request('/api/auth/change-password', {
      method: 'POST',
      headers,
      body: { newPassword },
    });
  },

  // 2. Student Dashboard & Courses
  getDashboard: async (
    email?: string,
    token?: string,
    cohortParams?: { branch?: string; year?: string; semester?: string; cgpa?: number; areaOfInterest?: string }
  ) => {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    const q = new URLSearchParams();
    if (email) q.append('email', email);
    if (cohortParams?.branch) q.append('branch', cohortParams.branch);
    if (cohortParams?.year) q.append('year', cohortParams.year);
    if (cohortParams?.semester) q.append('semester', cohortParams.semester);
    if (cohortParams?.cgpa != null) q.append('cgpa', String(cohortParams.cgpa));
    if (cohortParams?.areaOfInterest) q.append('areaOfInterest', cohortParams.areaOfInterest);
    const queryString = q.toString() ? `?${q.toString()}` : '';
    return await request(`/api/main/dashboard${queryString}`, { headers });
  },

  getCatalogue: async (params?: {
    email?: string;
    branch?: string;
    year?: string;
    semester?: string;
    search?: string;
    category?: string;
    scope?: string;
  }) => {
    const q = new URLSearchParams();
    if (params?.email) q.append('email', params.email);
    if (params?.branch) q.append('branch', params.branch);
    if (params?.year) q.append('year', params.year);
    if (params?.semester) q.append('semester', params.semester);
    if (params?.search) q.append('search', params.search);
    if (params?.category) q.append('category', params.category);
    if (params?.scope) q.append('scope', params.scope);
    return await request(`/api/main/catalogue?${q.toString()}`);
  },

  selectCourse: async (email: string, subject: string, approvedCourseId?: number, token?: string) => {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    return await request('/api/main/course/select', {
      method: 'POST',
      headers,
      body: { email, subject, approvedCourseId },
    });
  },

  requestCourse: async (email: string, title: string, reason?: string, token?: string) => {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    return await request('/api/main/course/request', {
      method: 'POST',
      headers,
      body: { email, title, reason },
    });
  },

  getCourseRequests: async (email?: string, token?: string) => {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    return await request(`/api/main/course/requests${email ? `?email=${encodeURIComponent(email)}` : ''}`, { headers });
  },

  generatePath: async (email: string, subject: string) => {
    return await request('/api/main/generate-path', {
      method: 'POST',
      body: { email, subject },
    });
  },

  generateCustomPath: async (email: string, customTopic: string, token?: string) => {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    const payload = { email, subject: customTopic, customTopic, isCustom: true, custom: true };
    try {
      return await request('/api/main/course/generate-custom', {
        method: 'POST',
        headers,
        body: payload,
      });
    } catch {
      try {
        return await request('/api/main/generate-path', {
          method: 'POST',
          headers,
          body: payload,
        });
      } catch {
        return await request('/api/main/course/select', {
          method: 'POST',
          headers,
          body: payload,
        });
      }
    }
  },

  getPhaseDetails: async (courseId?: number, subject?: string, phaseNumber: number = 1) => {
    const params = new URLSearchParams();
    if (courseId) params.append('courseId', String(courseId));
    if (subject) params.append('subject', subject);
    params.append('phaseNumber', String(phaseNumber));
    return await request(`/api/main/phase/details?${params.toString()}`);
  },

  toggleCourseDelete: async (courseId: number, isDeleted: boolean, token?: string) => {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    return await request('/api/main/course/toggle-delete', {
      method: 'POST',
      headers,
      body: { courseId, isDeleted },
    });
  },

  updateProfile: async (profile: any, token?: string) => {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    return await request('/api/main/profile/update', {
      method: 'POST',
      headers,
      body: profile,
    });
  },

  deleteAccount: async (email?: string, token?: string) => {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    const body = email ? { email } : undefined;
    try {
      return await request('/api/main/profile/delete', {
        method: 'DELETE',
        headers,
        body,
      });
    } catch {
      try {
        return await request('/api/main/profile/delete', {
          method: 'POST',
          headers,
          body,
        });
      } catch {
        return await request(`/api/main/profile/delete?email=${encodeURIComponent(email || '')}`, {
          method: 'DELETE',
          headers,
        });
      }
    }
  },

  // 3. Quiz Assessments (Strictly 10 Questions & Server-side Unlocking)
  generateQuiz: async (courseId?: number, subject?: string, phaseNumber: number = 1) => {
    const params = new URLSearchParams();
    if (courseId) params.append('courseId', String(courseId));
    if (subject) params.append('subject', subject);
    params.append('phaseNumber', String(phaseNumber));
    return await request(`/api/main/quiz/generate?${params.toString()}`);
  },

  submitQuiz: async (payload: {
    email: string;
    courseId?: number;
    subject?: string;
    phaseNumber: number;
    answers: Record<number, string>;
  }, token?: string) => {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    return await request('/api/main/quiz/submit', {
      method: 'POST',
      headers,
      body: payload,
    });
  },

  // 4. Faculty Hub & Analytics
  getFacultyOverview: async (branch?: string) => {
    return await request(`/api/faculty/overview${branch ? `?branch=${encodeURIComponent(branch)}` : ''}`);
  },

  getFacultyStudents: async (params: { branch?: string; year?: string; semester?: string; search?: string; status?: string; category?: string }) => {
    const q = new URLSearchParams();
    if (params.branch) q.append('branch', params.branch);
    if (params.year) q.append('year', params.year);
    if (params.semester) q.append('semester', params.semester);
    if (params.search) q.append('search', params.search);
    if (params.status) q.append('status', params.status);
    if (params.category) q.append('category', params.category);
    return await request(`/api/faculty/students?${q.toString()}`);
  },

  getStudentReport: async (studentId: number) => {
    return await request(`/api/faculty/student/${studentId}`);
  },

  recommendCourse: async (payload: {
    title: string;
    description?: string;
    branch: string;
    year: string;
    semester: string;
    facultyName: string;
    facultyEmail: string;
    priority?: string;
    deadline?: string;
  }) => {
    return await request('/api/faculty/recommend', {
      method: 'POST',
      body: payload,
    });
  },

  getFacultyRecommendations: async (facultyEmail?: string) => {
    return await request(`/api/faculty/recommendations${facultyEmail ? `?facultyEmail=${encodeURIComponent(facultyEmail)}` : ''}`);
  },

  deleteRecommendation: async (id: number) => {
    return await request(`/api/faculty/recommend/${id}`, { method: 'DELETE' });
  },

  // Advanced Faculty Command Center Endpoints
  getConceptHeatmap: async (branch?: string) => {
    return await request(`/api/faculty/analytics/concept-heatmap${branch ? `?branch=${encodeURIComponent(branch)}` : ''}`);
  },

  getEarlyWarningAnalytics: async (branch?: string) => {
    return await request(`/api/faculty/analytics/early-warning${branch ? `?branch=${encodeURIComponent(branch)}` : ''}`);
  },

  pushRemedialIntervention: async (payload: {
    topicName: string;
    targetBranch?: string;
    targetYear?: string;
    targetSemester?: string;
    instructorNote?: string;
    studentIds?: number[];
  }) => {
    return await request('/api/faculty/remedial/push', {
      method: 'POST',
      body: payload,
    });
  },

  sendInstructorNote: async (studentId: number, payload: { note: string; courseTitle?: string }) => {
    return await request(`/api/faculty/student/${studentId}/note`, {
      method: 'POST',
      body: payload,
    });
  },

  generateQuizPreview: async (payload: {
    topic: string;
    branch?: string;
    difficulty?: string;
    count?: number;
  }) => {
    return await request('/api/faculty/quiz/generate-preview', {
      method: 'POST',
      body: payload,
    });
  },

  publishFacultyQuiz: async (payload: {
    title: string;
    branch?: string;
    year?: string;
    semester?: string;
    questions?: any[];
  }) => {
    return await request('/api/faculty/quiz/create', {
      method: 'POST',
      body: payload,
    });
  },

  getObeAttainment: async (branch?: string) => {
    return await request(`/api/faculty/analytics/obe-attainment${branch ? `?branch=${encodeURIComponent(branch)}` : ''}`);
  },

  exportCohortSummary: async (branch?: string) => {
    return await request(`/api/faculty/export/cohort-summary${branch ? `?branch=${encodeURIComponent(branch)}` : ''}`);
  },

  // 5. AI Chat Hub (Student AI & Faculty AI)
  getChatSessions: async (email: string) => {
    return await request(`/v2/chat/sessions?email=${encodeURIComponent(email)}`);
  },

  createChatSession: async (email: string, contextType: 'STUDENT' | 'FACULTY' = 'STUDENT') => {
    return await request(`/v2/chat/new?email=${encodeURIComponent(email)}&contextType=${contextType}`, {
      method: 'POST',
    });
  },

  getChatHistory: async (sessionId: number) => {
    return await request(`/v2/chat/history/${sessionId}`);
  },

  sendMessage: async (email: string, sessionId: number, message: string) => {
    return await request('/v2/chat/send', {
      method: 'POST',
      body: { email, sessionId, message },
    });
  },

  updateChatStatus: async (sessionId: number, status: string) => {
    return await request(`/v2/chat/update-status/${sessionId}?status=${encodeURIComponent(status)}`, {
      method: 'POST',
    });
  },
};

export default api;
