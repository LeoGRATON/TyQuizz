import { useAuth } from "./AuthProvider";
import "./login.css";

/** Petit bloc avatar + nom + déconnexion, à poser dans un header */
export function UserMenu() {
  const { user, signOut } = useAuth();
  if (!user) return null;

  const handleSignOut = async () => {
    await signOut();
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith("ty-")) sessionStorage.removeItem(key);
    }
  };

  const initials = (user.displayName ?? user.email ?? "?").slice(0, 1).toUpperCase();

  return (
    <div className="gak-user">
      {user.photoURL ? (
        <img className="gak-avatar" src={user.photoURL} alt="" referrerPolicy="no-referrer" />
      ) : (
        <span className="gak-avatar gak-avatar--fallback">{initials}</span>
      )}
      <span className="gak-user-name">{user.displayName ?? user.email}</span>
      <button type="button" className="gak-signout" onClick={handleSignOut}>
        Déconnexion
      </button>
    </div>
  );
}
