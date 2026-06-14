import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Alert, AlertDescription } from "../components/ui/alert";
import { toast } from "sonner";
import { COUNTRIES } from "../lib/countries";

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const r = await login(email, password);
    setLoading(false);
    if (r.ok) {
      toast.success("Connexion réussie");
      navigate(location.state?.from || "/dashboard");
    } else setError(r.error);
  }

  return (
    <div className="pt-24 pb-12 max-w-md mx-auto px-4">
      <Card data-testid="login-card">
        <CardHeader>
          <CardTitle className="font-display text-3xl">Bon retour</CardTitle>
          <CardDescription>Connectez-vous pour publier un voyage ou envoyer un colis.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <Label>Email</Label>
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} data-testid="login-email" />
            </div>
            <div>
              <Label>Mot de passe</Label>
              <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} data-testid="login-password" />
            </div>
            {error && (
              <Alert variant="destructive">
                <AlertDescription data-testid="login-error">{error}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" disabled={loading} className="w-full rounded-full" data-testid="login-submit">
              {loading ? "Connexion…" : "Se connecter"}
            </Button>
            <p className="text-sm text-muted-foreground text-center">
              Pas de compte ?{" "}
              <Link to="/register" className="text-accent font-medium" data-testid="goto-register">
                Créer un compte
              </Link>
            </p>
            <div className="text-xs text-muted-foreground border-t border-border pt-3 space-y-1">
              <div className="font-semibold uppercase tracking-widest text-[10px]">Démo</div>
              <div>voyageur@demo.com / demo1234</div>
              <div>expediteur@demo.com / demo1234</div>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", country: "FR", phone: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function upd(k, v) { setForm((f) => ({ ...f, [k]: v })); }

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true); setError("");
    const r = await register(form);
    setLoading(false);
    if (r.ok) {
      toast.success("Compte créé");
      navigate("/dashboard");
    } else setError(r.error);
  }

  return (
    <div className="pt-24 pb-12 max-w-md mx-auto px-4">
      <Card data-testid="register-card">
        <CardHeader>
          <CardTitle className="font-display text-3xl">Créer un compte</CardTitle>
          <CardDescription>Voyageur ou expéditeur — un seul compte suffit.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <Label>Nom complet</Label>
              <Input required value={form.name} onChange={(e) => upd("name", e.target.value)} data-testid="register-name" />
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" required value={form.email} onChange={(e) => upd("email", e.target.value)} data-testid="register-email" />
            </div>
            <div>
              <Label>Mot de passe (min. 6)</Label>
              <Input type="password" minLength={6} required value={form.password} onChange={(e) => upd("password", e.target.value)} data-testid="register-password" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Pays de résidence</Label>
                <Select value={form.country} onValueChange={(v) => upd("country", v)}>
                  <SelectTrigger data-testid="register-country"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {COUNTRIES.map((c) => <SelectItem key={c.code} value={c.code}>{c.flag} {c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Téléphone</Label>
                <Input value={form.phone} onChange={(e) => upd("phone", e.target.value)} placeholder="+33…" data-testid="register-phone" />
              </div>
            </div>
            {error && (
              <Alert variant="destructive">
                <AlertDescription data-testid="register-error">{error}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" disabled={loading} className="w-full rounded-full" data-testid="register-submit">
              {loading ? "Création…" : "Créer mon compte"}
            </Button>
            <p className="text-sm text-muted-foreground text-center">
              Déjà inscrit ?{" "}
              <Link to="/login" className="text-accent font-medium" data-testid="goto-login">Se connecter</Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
