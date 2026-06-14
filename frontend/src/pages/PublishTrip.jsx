import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, formatApiError } from "../lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { COUNTRIES } from "../lib/countries";
import { toast } from "sonner";
import { Plane } from "lucide-react";

export default function PublishTrip() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    from_country: "FR", to_country: "SN",
    departure_date: "", arrival_date: "",
    weight_kg: 10, price_per_kg: 8, notes: "",
  });
  const [loading, setLoading] = useState(false);
  function upd(k, v) { setForm((f) => ({ ...f, [k]: v })); }

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/trips", {
        ...form,
        weight_kg: parseFloat(form.weight_kg),
        price_per_kg: parseFloat(form.price_per_kg),
      });
      toast.success("Voyage publié");
      navigate("/dashboard");
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="pt-24 pb-12 max-w-2xl mx-auto px-4">
      <Card data-testid="publish-trip-card">
        <CardHeader>
          <CardTitle className="font-display text-3xl flex items-center gap-2">
            <Plane className="w-7 h-7 text-accent" /> Publier un voyage
          </CardTitle>
          <CardDescription>Annoncez votre trajet et la capacité disponible.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label>Pays de départ</Label>
                <Select value={form.from_country} onValueChange={(v) => upd("from_country", v)}>
                  <SelectTrigger data-testid="publish-from"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {COUNTRIES.map((c) => <SelectItem key={c.code} value={c.code}>{c.flag} {c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Pays d'arrivée</Label>
                <Select value={form.to_country} onValueChange={(v) => upd("to_country", v)}>
                  <SelectTrigger data-testid="publish-to"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {COUNTRIES.map((c) => <SelectItem key={c.code} value={c.code}>{c.flag} {c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Date de départ</Label>
                <Input type="date" required value={form.departure_date} onChange={(e) => upd("departure_date", e.target.value)} data-testid="publish-departure" />
              </div>
              <div>
                <Label>Date d'arrivée</Label>
                <Input type="date" required value={form.arrival_date} onChange={(e) => upd("arrival_date", e.target.value)} data-testid="publish-arrival" />
              </div>
              <div>
                <Label>Kilos disponibles</Label>
                <Input type="number" min="0.1" step="0.1" required value={form.weight_kg} onChange={(e) => upd("weight_kg", e.target.value)} data-testid="publish-weight" />
              </div>
              <div>
                <Label>Tarif par kg (€)</Label>
                <Input type="number" min="0" step="0.5" required value={form.price_per_kg} onChange={(e) => upd("price_per_kg", e.target.value)} data-testid="publish-price" />
              </div>
            </div>
            <div>
              <Label>Notes (optionnel)</Label>
              <Textarea rows={3} value={form.notes} onChange={(e) => upd("notes", e.target.value)} placeholder="Préférences, point de rendez-vous, etc." data-testid="publish-notes" />
            </div>
            <Button type="submit" disabled={loading} className="w-full rounded-full" data-testid="publish-submit">
              {loading ? "Publication…" : "Publier le voyage"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
