import type {
  AuthSession,
  LoginCredentials,
  RegisterPayload,
  User,
} from '../types/auth';
import { api } from './api';

const SESSION_KEY = 'outreachiq_preview_session';
const PREVIEW_MODE_ENABLED = import.meta.env.VITE_ENABLE_PREVIEW_MODE === 'true';

interface StoredSession extends AuthSession {
  token?: string;
}

function buildPreviewSession(email: string, name?: string): StoredSession {
  const emailName = email.split('@')[0] || 'User';
  const formattedName =
    name ||
    emailName
      .split(/[._-]/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');

  return {
    user: {
      id: 'preview-user-1',
      name: formattedName || 'Alex Morgan',
      email,
      role: 'Workspace Admin',
    },
    isMockSession: true,
  };
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    try {
      const { data } = await api.post<{
        user: { id: string; email: string };
        token: string;
      }>('/auth/login', credentials);

      const session: StoredSession = {
        user: {
          id: data.user.id,
          name: data.user.email.split('@')[0] || 'User',
          email: data.user.email,
          role: 'Workspace Admin',
        },
        token: data.token,
        isMockSession: false,
      };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      return { user: session.user, isMockSession: false };
    } catch (error) {
      // Fall back to Preview Mode only when backend is unreachable
      const msg = error instanceof Error ? error.message : '';
      if (PREVIEW_MODE_ENABLED && (msg.includes('Network Error') || msg.includes('timeout'))) {
        const preview = buildPreviewSession(credentials.email);
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(preview));
        return { user: preview.user, isMockSession: true };
      }
      throw error;
    }
  },

  async register(payload: RegisterPayload): Promise<AuthSession> {
    try {
      const { data } = await api.post<{
        user: { id: string; email: string };
        token: string;
      }>('/auth/signup', {
        email: payload.email,
        password: payload.password,
      });

      const session: StoredSession = {
        user: {
          id: data.user.id,
          name: payload.name,
          email: data.user.email,
          role: 'Workspace Admin',
        },
        token: data.token,
        isMockSession: false,
      };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      return { user: session.user, isMockSession: false };
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (PREVIEW_MODE_ENABLED && (msg.includes('Network Error') || msg.includes('timeout'))) {
        const preview = buildPreviewSession(payload.email, payload.name);
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(preview));
        return { user: preview.user, isMockSession: true };
      }
      throw error;
    }
  },

  async logout(): Promise<void> {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      const token = raw ? (JSON.parse(raw) as StoredSession).token : undefined;
      if (token) await api.post('/auth/logout');
    } catch {
      // Clear local state even if the API is unavailable or the token expired.
    }
    sessionStorage.removeItem(SESSION_KEY);
  },

  getStoredSession(): AuthSession | null {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as StoredSession;
      return {
        user: parsed.user as User,
        isMockSession: Boolean(parsed.isMockSession),
      };
    } catch {
      return null;
    }
  },
};
