import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  type User,
} from "firebase/auth";
import { getFirebaseAuth, googleProvider } from "./firebase";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  error: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

type Props = {
  children: ReactNode;
  /** Restreint l'accès à certains domaines, ex. ["liberty.fr"] */
  allowedDomains?: string[];
};

const ERRORS: Record<string, string> = {
  "auth/popup-closed-by-user": "Connexion annulée.",
  "auth/cancelled-popup-request": "Connexion annulée.",
  "auth/network-request-failed": "Problème réseau, réessaie.",
  "auth/unauthorized-domain": "Ce domaine n'est pas autorisé dans Firebase.",
  "auth/invalid-api-key": "La configuration Firebase est invalide.",
};

export function AuthProvider({ children, allowedDomains }: Props) {
  const auth = getFirebaseAuth();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      if (u && allowedDomains?.length) {
        const domain = u.email?.split("@")[1] ?? "";
        if (!allowedDomains.includes(domain)) {
          await fbSignOut(auth);
          setError(`Seuls les comptes ${allowedDomains.map((d) => "@" + d).join(", ")} sont autorisés.`);
          setUser(null);
          setLoading(false);
          return;
        }
      }
      setUser(u);
      setLoading(false);
    }, () => {
      setError("Impossible de vérifier la session Google. Réessaie.");
      setLoading(false);
    });
  }, [allowedDomains]);

  const signInWithGoogle = useCallback(async () => {
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e) {
      const code = (e as { code?: string }).code ?? "";
      // Popups bloquées (Safari iOS, navigateurs intégrés) → redirection
      if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      setError(ERRORS[code] ?? "Impossible de se connecter. Réessaie.");
    }
  }, []);

  const signOut = useCallback(() => fbSignOut(auth), []);

  const getIdToken = useCallback(
    async () => (auth.currentUser ? auth.currentUser.getIdToken() : null),
    []
  );

  const value = useMemo(
    () => ({ user, loading, error, signInWithGoogle, signOut, getIdToken }),
    [user, loading, error, signInWithGoogle, signOut, getIdToken]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans <AuthProvider>");
  return ctx;
}
