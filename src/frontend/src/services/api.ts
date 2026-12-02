const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN';
}

export interface Lesson {
  id: number;
  titulo: string;
  nivel: 'PRINCIPIANTE' | 'INTERMEDIO' | 'AVANZADO';
  categoria: string;
  contenido: string;
  fen: string;
  jugadas: string[];
  createdAt: string;
}

export interface Exercise {
  id: number;
  titulo: string;
  nivel: 'PRINCIPIANTE' | 'INTERMEDIO' | 'AVANZADO';
  fen: string;
  solucionUci: string[];
  pista?: string | null;
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('chessmind_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Error en la petición al servidor');
  }
  return data as T;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (name: string, email: string, password: string, role: string) =>
    request<{ message: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role }),
    }),

  getProfile: () => request<User>('/auth/me'),

  getLessons: (nivel?: string) =>
    request<Lesson[]>(`/chess/lessons${nivel ? `?nivel=${nivel}` : ''}`),

  createLesson: (payload: {
    titulo: string;
    nivel: string;
    categoria: string;
    contenido: string;
    jugadas: string[];
  }) =>
    request<{ message: string; lesson: Lesson }>('/chess/lessons', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getExercises: () => request<Exercise[]>('/chess/exercises'),

  verifyExercise: (id: number, moves: string[]) =>
    request<{ correct: boolean; message: string; pista?: string | null }>(
      `/chess/exercises/${id}/verify`,
      {
        method: 'POST',
        body: JSON.stringify({ moves }),
      }
    ),
};