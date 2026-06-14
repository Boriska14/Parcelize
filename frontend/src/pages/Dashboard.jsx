import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatApiError } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
import { Card, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { countryLabel } from "../lib/countries";
import { ArrowRight, Calendar, Package, Plane, Plus, Star } from "lucide-react";
import { toast } from "sonner";

const STATUS_LABEL = {
  pending_payment: { label: "En attente paiement", color: "warning" },
  paid: { label: "Payé (séquestre)", color: "secondary" },
  accepted: { label: "Accepté", color: "secondary" },
  in_transit: { label: "En transit", color: "secondary" },
  delivered: { label: "Livré (à confirmer)", color: "warning" },
  completed: { label: "Terminé", color: "success" },
};

function renderParcels({ loading, items, role, emptyText }) {
  if (loading) return <EmptyState text="Chargement…" />;
  if (items.length === 0) return <EmptyState text={emptyText} />;
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {items.map((p) => <ParcelCard key={p.id} parcel={p} role={role} />)}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [a, b, c] = await Promise.all([
        api.get("/trips/mine"),
        api.get("/parcels/mine"),
        api.get("/parcels/incoming"),
      ]);
      setTrips(a.data); setOutgoing(b.data); setIncoming(c.data);
    } catch (e) {
      toast.error(formatApiError(e));
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="pt-24 pb-12 max-w-7xl mx-auto px-4 sm:px-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <Badge variant="outline" className="rounded-full uppercase tracking-[0.2em] text-[10px]">Tableau de bord</Badge>
          <h1 className="font-display text-4xl sm:text-5xl font-black mt-2 tracking-tight">Bonjour, {user?.name?.split(" ")[0]}</h1>
          <p className="text-muted-foreground mt-1">
            {user?.rating_count > 0
              ? <>Note moyenne <Star className="inline w-4 h-4 text-accent" /> {user.rating_avg.toFixed(1)} ({user.rating_count})</>
              : "Votre activité voyageur & expéditeur en un coup d'œil."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild className="rounded-full" data-testid="dash-publish-trip"><Link to="/publish"><Plane className="w-4 h-4 mr-1" /> Publier un voyage</Link></Button>
          <Button asChild variant="outline" className="rounded-full" data-testid="dash-find-trip"><Link to="/trips"><Plus className="w-4 h-4 mr-1" /> Envoyer un colis</Link></Button>
        </div>
      </div>

      <Tabs defaultValue="outgoing" className="w-full">
        <TabsList className="grid grid-cols-3 max-w-xl">
          <TabsTrigger value="outgoing" data-testid="tab-outgoing">Mes envois ({outgoing.length})</TabsTrigger>
          <TabsTrigger value="incoming" data-testid="tab-incoming">Demandes reçues ({incoming.length})</TabsTrigger>
          <TabsTrigger value="trips" data-testid="tab-trips">Mes voyages ({trips.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="outgoing" className="mt-6">
          {renderParcels({ loading, items: outgoing, role: "sender", emptyText: "Aucun envoi pour l'instant." })}
        </TabsContent>

        <TabsContent value="incoming" className="mt-6">
          {renderParcels({ loading, items: incoming, role: "traveler", emptyText: "Aucune demande reçue." })}
        </TabsContent>

        <TabsContent value="trips" className="mt-6">
          {loading && <EmptyState text="Chargement…" />}
          {!loading && trips.length === 0 && <EmptyState text="Aucun voyage publié." />}
          {!loading && trips.length > 0 && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {trips.map((t) => (
                <Card key={t.id} className="border-border" data-testid={`my-trip-${t.id}`}>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      {countryLabel(t.from_country)} <ArrowRight className="w-4 h-4 text-accent" /> {countryLabel(t.to_country)}
                    </div>
                    <div className="text-sm text-muted-foreground flex items-center gap-2"><Calendar className="w-4 h-4" /> {t.departure_date} → {t.arrival_date}</div>
                    <div className="flex justify-between items-center pt-2 border-t border-border">
                      <Badge variant="secondary" className="rounded-full">{t.weight_available_kg}/{t.weight_kg} kg restant</Badge>
                      <span className="font-display text-lg text-accent font-bold">{t.price_per_kg} €/kg</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EmptyState({ text }) {
  return <Card><CardContent className="py-10 text-center text-muted-foreground" data-testid="dash-empty">{text}</CardContent></Card>;
}

function ParcelCard({ parcel, role }) {
  const st = STATUS_LABEL[parcel.status] || { label: parcel.status, color: "secondary" };
  return (
    <Card className="border-border hover:border-accent/60 transition-colors" data-testid={`parcel-card-${parcel.id}`}>
      <CardContent className="p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Package className="w-4 h-4 text-accent" />
            {countryLabel(parcel.from_country)} <ArrowRight className="w-3 h-3" /> {countryLabel(parcel.to_country)}
          </div>
          <Badge variant="secondary" className="rounded-full text-xs">{st.label}</Badge>
        </div>
        <div className="text-sm text-muted-foreground">
          {parcel.weight_kg} kg • {role === "sender" ? `avec ${parcel.traveler_name}` : `de ${parcel.sender_name}`}
        </div>
        <div className="flex justify-between items-center pt-2 border-t border-border">
          <span className="font-display text-lg font-bold text-accent">{parcel.total.toFixed(2)} €</span>
          <Button asChild size="sm" className="rounded-full" data-testid={`open-mission-${parcel.id}`}>
            <Link to={`/mission/${parcel.id}`}>Ouvrir</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
