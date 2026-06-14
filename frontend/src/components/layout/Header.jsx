import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import { Button } from "../ui/button";
import { Moon, Sun, Package, LogOut, LayoutDashboard, Plus, Compass } from "lucide-react";

export default function Header() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  return (
    <header
      className="fixed top-0 inset-x-0 z-50 backdrop-blur-xl bg-background/70 border-b border-border/60"
      data-testid="app-header"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group" data-testid="logo-link">
          <span className="relative h-9 w-9 rounded-xl bg-primary text-primary-foreground grid place-items-center font-display font-black text-lg shadow-sm">
            P
          </span>
          <div className="leading-tight">
            <span className="font-display text-xl font-black tracking-tight">Parcelize</span>
            <span className="block text-[10px] uppercase tracking-[0.2em] text-muted-foreground">co-shipping</span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          <NavTab to="/trips" icon={<Compass className="w-4 h-4" />} label="Voyages" testid="nav-trips" />
          {user && (
            <>
              <NavTab to="/dashboard" icon={<LayoutDashboard className="w-4 h-4" />} label="Tableau de bord" testid="nav-dashboard" />
              <NavTab to="/publish" icon={<Plus className="w-4 h-4" />} label="Publier un voyage" testid="nav-publish" />
            </>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggle}
            data-testid="theme-toggle"
            aria-label="Basculer thème"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
          {user ? (
            <div className="flex items-center gap-2">
              <div className="hidden sm:block text-right leading-tight">
                <div className="text-sm font-medium">{user.name}</div>
                <div className="text-[11px] text-muted-foreground">{user.email}</div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  await logout();
                  navigate("/");
                }}
                data-testid="logout-btn"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" data-testid="header-login-btn">
                <Link to="/login">Connexion</Link>
              </Button>
              <Button asChild size="sm" className="rounded-full" data-testid="header-register-btn">
                <Link to="/register">S'inscrire</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function NavTab({ to, icon, label, testid }) {
  return (
    <NavLink
      to={to}
      data-testid={testid}
      className={({ isActive }) =>
        `inline-flex items-center gap-2 px-3 py-2 rounded-full text-sm transition-colors ${
          isActive
            ? "bg-primary text-primary-foreground"
            : "text-foreground/70 hover:text-foreground hover:bg-muted"
        }`
      }
    >
      {icon}
      {label}
    </NavLink>
  );
}
