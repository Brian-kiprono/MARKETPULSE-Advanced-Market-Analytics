export type AuthStatus = 'guest' | 'authenticated' | 'loading' | 'error';

export interface UserProfile {
  id: string;
  displayName: string;
  email?: string;
  mode: 'local-guest' | 'cloud-authenticated';
}

export interface AuthState {
  status: AuthStatus;
  user: UserProfile;
  cloudSyncAvailable: boolean;
  error?: string;
}

export interface AuthAdapter {
  getState(): Promise<AuthState>;
  signInWithEmail?(email: string, password: string): Promise<AuthState>;
  signOut(): Promise<AuthState>;
}

/**
 * Local Guest Auth Adapter: keeps MARKETPULSE immediately usable without
 * mandatory login while maintaining clean interface parity with Supabase Auth.
 */
export class LocalGuestAuthAdapter implements AuthAdapter {
  async getState(): Promise<AuthState> {
    return {
      status: 'guest',
      user: {
        id: 'local-workspace',
        displayName: 'Local Analyst',
        mode: 'local-guest',
      },
      cloudSyncAvailable: false,
    };
  }

  async signOut(): Promise<AuthState> {
    return this.getState();
  }
}

export const authAdapter: AuthAdapter = new LocalGuestAuthAdapter();
