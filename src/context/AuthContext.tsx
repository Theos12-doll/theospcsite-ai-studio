import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { auth, googleProvider } from '../firebase/config';
import { INITIAL_ADMIN_EMAILS, INITIAL_MODERATOR_EMAILS } from '../data/defaults';
import { checkUserAdminRole } from '../services/db';
import type { AdminRole } from '../types/models';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  adminRole: AdminRole | null;
  isBootstrapSuperAdmin: boolean;
  checkingAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [adminRole, setAdminRole] = useState<AdminRole | null>(null);
  const [isBootstrapSuperAdmin, setIsBootstrapSuperAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  useEffect(() => {
    let revision = 0;
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      const currentRevision = ++revision;
      setUser(nextUser);
      setAdminRole(null);
      setIsBootstrapSuperAdmin(false);
      if (!nextUser) {
        setCheckingAdmin(false);
        setAuthReady(true);
        return;
      }

      setCheckingAdmin(true);
      const email = nextUser.email?.toLowerCase() || '';
      const bootstrap =
        Boolean(nextUser.emailVerified) && INITIAL_ADMIN_EMAILS.includes(email);
      setIsBootstrapSuperAdmin(bootstrap);

      if (bootstrap) {
        setAdminRole('super_admin');
      } else if (nextUser.emailVerified && email) {
        const res = await checkUserAdminRole(email).catch(() => ({ exists: false, role: null }));
        if (currentRevision !== revision) return;
        if (res.exists) {
          setAdminRole(res.role);
        } else if (INITIAL_MODERATOR_EMAILS.includes(email)) {
          setAdminRole('admin');
        } else {
          setAdminRole(null);
        }
      } else {
        setAdminRole(null);
      }
      setCheckingAdmin(false);
      setAuthReady(true);
    });
    return () => {
      revision++;
      unsub();
    };
  }, []);

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const isSuperAdmin = adminRole === 'super_admin';
  const isAdmin = adminRole === 'super_admin' || adminRole === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        isSuperAdmin,
        adminRole,
        isBootstrapSuperAdmin,
        checkingAdmin,
        signInWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
