import * as React from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from "firebase/auth";
import { toast } from "sonner";
import { auth, googleAuthProvider } from "@/src/lib/firebase";

interface AuthContextValue {
  user: User | null;
  idToken: string | null;
  loading: boolean;
  signingIn: boolean;
  signInWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
  getFreshToken: () => Promise<string | null>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null);
  const [idToken, setIdToken] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [signingIn, setSigningIn] = React.useState(false);

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          const token = await nextUser.getIdToken();
          setIdToken(token);
          await fetch("/api/auth/me", {
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => {});
        } catch {
          setIdToken(null);
        }
      } else {
        setIdToken(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = React.useCallback(async () => {
    setSigningIn(true);
    try {
      const credential = await signInWithPopup(auth, googleAuthProvider);
      const token = await credential.user.getIdToken();
      setIdToken(token);
      setUser(credential.user);
      await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
      toast.success(
        `Signed in as ${credential.user.displayName || credential.user.email}`
      );
      return credential.user;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Google sign-in failed.";
      if (
        message.includes("popup-closed-by-user") ||
        message.includes("popup-blocked") ||
        message.includes("INTERNAL ASSERTION FAILED")
      ) {
        try {
          await signInWithRedirect(auth, googleAuthProvider);
          return null;
        } catch (redirectErr) {
          const rMsg =
            redirectErr instanceof Error
              ? redirectErr.message
              : "Redirect sign-in failed.";
          toast.error(rMsg);
        }
      } else {
        toast.error(message);
      }
      return null;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const logout = React.useCallback(async () => {
    await signOut(auth);
    setIdToken(null);
    setUser(null);
    toast.success("Signed out");
  }, []);

  const getFreshToken = React.useCallback(async () => {
    if (!auth.currentUser) return null;
    try {
      const token = await auth.currentUser.getIdToken();
      setIdToken(token);
      return token;
    } catch {
      return idToken;
    }
  }, [idToken]);

  const value = React.useMemo(
    () => ({
      user,
      idToken,
      loading,
      signingIn,
      signInWithGoogle,
      logout,
      getFreshToken,
    }),
    [user, idToken, loading, signingIn, signInWithGoogle, logout, getFreshToken]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider />");
  }
  return ctx;
}
