import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatApiError } from "../lib/api";
import { Card, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Label } from "../components/ui/label";
import { COUNTRIES, countryLabel } from "../lib/countries";
import { Plane, ArrowRight, Star, Calendar } from "lucide-react";
import { toast } from "sonner";

function renderTripsList({ loading, trips }) {
  if (loading) return <div className="text-muted-foreground py-10 text-center" data-testid="trips-loading">Chargement…</div>;
  if (trips.length === 0) {
    return (
      <Card><CardContent className="py-12 text-center text-muted-foreground" data-testid="trips-empty">
        Aucun voyage trouvé pour ces critères.
      </CardContent></Card>
    );
  }
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="trips-grid">
      {trips.map((t) => <TripCard key={t.id} trip={t} />)}
    </div>
  );
}

export default function Trips() {
  const [trips, setTrips] = useState([]);
  const [from, setFrom] = useState("ALL");
  const [to, setTo] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const params = {};
    if (from !== "ALL") params.from_country = from;
    if (to !== "ALL") params.to_country = to;
    try {
      const r = await api.get("/trips", { params });
      setTrips(r.data);
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="pt-24 pb-12 max-w-7xl mx-auto px-4 sm:px-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <Badge variant="outline" className="rounded-full uppercase tracking-[0.2em] text-[10px]">Voyageurs disponibles</Badge>
          <h1 className="font-display text-4xl sm:text-5xl font-black mt-3 tracking-tight">Trouvez votre voyageur</h1>
          <p className="text-muted-foreground mt-1">Filtrez par pays de départ et d'arrivée.</p>
        </div>
        <Button asChild className="rounded-full" data-testid="trips-publish-cta">
          <Link to="/publish"><Plane className="w-4 h-4 mr-1" /> Publier un voyage</Link>
        </Button>
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mb-6">
        <div>
          <Label className="text-xs uppercase tracking-widest text-muted-foreground">De</Label>
          <Select value={from} onValueChange={setFrom}>
            <SelectTrigger data-testid="filter-from"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tous les pays</SelectItem>
              {COUNTRIES.map((c) => <SelectItem key={c.code} value={c.code}>{c.flag} {c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs uppercase tracking-widest text-muted-foreground">Vers</Label>
          <Select value={to} onValueChange={setTo}>
            <SelectTrigger data-testid="filter-to"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tous les pays</SelectItem>
              {COUNTRIES.map((c) => <SelectItem key={c.code} value={c.code}>{c.flag} {c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {renderTripsList({ loading, trips })}
    </div>
  );
}

function TripCard({ trip }) {
  return (
    <Card className="overflow-hidden border-border hover:border-accent/60 transition-colors group" data-testid={`trip-card-${trip.id}`}>
      <CardContent className="p-5 space-y-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-semibold">{countryLabel(trip.from_country)}</span>
            <ArrowRight className="w-4 h-4 text-accent" />
            <span className="font-semibold">{countryLabel(trip.to_country)}</span>
          </div>
          <Badge variant="secondary" className="rounded-full">{trip.weight_available_kg} kg dispo</Badge>
        </div>

        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Calendar className="w-4 h-4" />
          <span>{trip.departure_date} → {trip.arrival_date}</span>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-border">
          <div>
            <div className="text-sm font-medium">{trip.traveler_name}</div>
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              <Star className="w-3 h-3 text-accent" />
              {trip.traveler_rating_count ? `${trip.traveler_rating_avg.toFixed(1)} (${trip.traveler_rating_count})` : "Nouveau"}
            </div>
          </div>
          <div className="text-right">
            <div className="font-display text-2xl font-bold text-accent">{trip.price_per_kg} €</div>
            <div className="text-[11px] uppercase tracking-widest text-muted-foreground">par kg</div>
          </div>
        </div>

        <Button asChild className="w-full rounded-full" data-testid={`trip-send-btn-${trip.id}`}>
          <Link to={`/send/${trip.id}`}>Envoyer un colis</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
