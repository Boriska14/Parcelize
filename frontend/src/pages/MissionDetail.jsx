import { useCallback, useEffect, useState, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { api, formatApiError } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Badge } from "../components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
import { RadioGroup, RadioGroupItem } from "../components/ui/radio-group";
import { Alert, AlertDescription } from "../components/ui/alert";
import { toast } from "sonner";
import { countryLabel } from "../lib/countries";
import { ArrowRight, ShieldCheck, Send, Star, CreditCard, Smartphone, Package, CheckCircle2 } from "lucide-react";

const STATUS_LABELS = {
  pending_payment: "En attente de paiement",
  paid: "Payé (séquestre)",
  accepted: "Accepté par le voyageur",
  in_transit: "En transit",
  delivered: "Livré (à confirmer)",
  completed: "Terminé",
};

const MESSAGE_POLL_MS = 4000;

function renderCompletedAction({ isSender, parcel, id, onDone }) {
  if (isSender && !parcel.rating) return <RatingPanel id={id} onDone={onDone} />;
  if (parcel.rating) {
    return (
      <div className="text-sm">
        Note : {"★".repeat(parcel.rating.stars)}
        {"☆".repeat(5 - parcel.rating.stars)}{" "}
        <span className="text-muted-foreground">{parcel.rating.comment}</span>
      </div>
    );
  }
  return <div className="text-sm text-muted-foreground">Mission terminée.</div>;
}

export default function MissionDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [parcel, setParcel] = useState(null);
  const [messages, setMessages] = useState([]);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef(null);

  async function loadAll() {
    try {
      const [p, m] = await Promise.all([api.get(`/parcels/${id}`), api.get(`/parcels/${id}/messages`)]);
      setParcel(p.data); setMessages(m.data);
    } catch (e) { toast.error(formatApiError(e)); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadAll(); }, [id]);
  useEffect(() => {
    const t = setInterval(async () => {
      try {
        const m = await api.get(`/parcels/${id}/messages`);
        setMessages(m.data);
      } catch (err) {
        console.warn("message poll failed", err);
      }
    }, MESSAGE_POLL_MS);
    return () => clearInterval(t);
  }, [id]);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  if (loading || !parcel) return <div className="pt-24 text-center text-muted-foreground" data-testid="mission-loading">Chargement…</div>;

  const isSender = user?.id === parcel.sender_id;
  const isTraveler = user?.id === parcel.traveler_id;

  async function sendMessage(e) {
    e.preventDefault();
    if (!msg.trim()) return;
    try {
      const r = await api.post(`/parcels/${id}/messages`, { content: msg });
      setMessages((arr) => [...arr, r.data]);
      setMsg("");
    } catch (e) { toast.error(formatApiError(e)); }
  }

  async function action(path) {
    try {
      await api.post(`/parcels/${id}/${path}`);
      toast.success("Mis à jour");
      await loadAll();
    } catch (e) { toast.error(formatApiError(e)); }
  }

  return (
    <div className="pt-24 pb-12 max-w-6xl mx-auto px-4">
      <div className="mb-6 flex items-center justify-between flex-wrap gap-2">
        <div>
          <Link to="/dashboard" className="text-sm text-muted-foreground hover:text-foreground">← Tableau de bord</Link>
          <h1 className="font-display text-3xl sm:text-4xl font-black tracking-tight mt-1 flex items-center gap-2">
            <Package className="w-7 h-7 text-accent" /> Mission #{parcel.id.slice(0, 8)}
          </h1>
        </div>
        <Badge className="rounded-full text-sm py-1 px-3" data-testid="mission-status">{STATUS_LABELS[parcel.status]}</Badge>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* LEFT: details + actions */}
        <div className="lg:col-span-2 space-y-4">
          <Card data-testid="mission-overview">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 text-lg font-semibold">
                {countryLabel(parcel.from_country)} <ArrowRight className="w-5 h-5 text-accent" /> {countryLabel(parcel.to_country)}
              </div>
              <div className="grid sm:grid-cols-3 gap-4 mt-4 text-sm">
                <Item label="Voyageur" value={parcel.traveler_name} />
                <Item label="Expéditeur" value={parcel.sender_name} />
                <Item label="Poids" value={`${parcel.weight_kg} kg`} />
                <Item label="Type" value={parcel.type} />
                <Item label="Tarif" value={`${parcel.price_per_kg} €/kg`} />
                <Item label="Total" value={`${parcel.total.toFixed(2)} €`} accent />
              </div>
              {parcel.description && <p className="text-sm text-muted-foreground mt-4">« {parcel.description} »</p>}

              <div className="mt-5 flex gap-4">
                {parcel.photo_b64 && (
                  <div className="relative h-32 w-32 rounded-xl overflow-hidden border border-border">
                    <img src={parcel.photo_b64} alt="colis" className={`w-full h-full object-cover ${parcel.photo_blurred ? "blur-md" : ""}`} />
                  </div>
                )}
                <div className="text-sm space-y-1">
                  <div className="text-xs uppercase tracking-widest text-muted-foreground">Destinataire</div>
                  <div className="font-medium">{parcel.recipient_name}</div>
                  <div className="text-muted-foreground">{parcel.recipient_phone}</div>
                  <div className="text-muted-foreground">ID : <span className="font-mono">{parcel.recipient_id_number_masked}</span></div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <h3 className="font-display text-xl font-bold mb-3">Détails du paiement</h3>
              <div className="text-sm space-y-1">
                <Row k="Sous-total" v={`${parcel.subtotal.toFixed(2)} €`} />
                <Row k="Frais de service" v={`${parcel.service_fee.toFixed(2)} €`} />
                <Row k="Total" v={`${parcel.total.toFixed(2)} €`} bold />
                <Row k="Statut paiement" v={parcel.payment_status} />
                {parcel.payment_method && <Row k="Méthode" v={parcel.payment_method} />}
              </div>
              <Alert className="mt-4">
                <ShieldCheck className="w-4 h-4" />
                <AlertDescription>Les fonds sont bloqués en séquestre. Ils seront libérés au voyageur après confirmation de la livraison.</AlertDescription>
              </Alert>
            </CardContent>
          </Card>

          {/* Actions per role / status */}
          <Card>
            <CardContent className="p-6 space-y-4">
              <h3 className="font-display text-xl font-bold">Prochaine étape</h3>

              {isSender && parcel.status === "pending_payment" && <PaymentPanel id={id} onPaid={loadAll} />}

              {isTraveler && parcel.status === "paid" && (
                <Button onClick={() => action("accept")} className="rounded-full" data-testid="action-accept">Accepter la mission</Button>
              )}
              {isTraveler && parcel.status === "accepted" && (
                <Button onClick={() => action("pickup")} className="rounded-full" data-testid="action-pickup">Colis récupéré (départ)</Button>
              )}
              {isTraveler && (parcel.status === "accepted" || parcel.status === "in_transit") && (
                <Button onClick={() => action("deliver")} variant="outline" className="rounded-full" data-testid="action-deliver">Marquer comme livré</Button>
              )}
              {isSender && parcel.status === "delivered" && (
                <Button onClick={() => action("confirm-delivery")} className="rounded-full" data-testid="action-confirm-delivery">
                  <CheckCircle2 className="w-4 h-4 mr-1" /> Confirmer la livraison (libérer le paiement)
                </Button>
              )}
              {parcel.status === "completed" && renderCompletedAction({ isSender, parcel, id, onDone: loadAll })}
              {parcel.status !== "pending_payment" && !((isTraveler && (parcel.status === "paid" || parcel.status === "accepted" || parcel.status === "in_transit")) || (isSender && parcel.status === "delivered") || parcel.status === "completed") && (
                <div className="text-sm text-muted-foreground">Aucune action requise pour vous à ce stade.</div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* RIGHT: chat */}
        <div className="lg:col-span-1">
          <Card className="flex flex-col h-[640px]" data-testid="mission-chat">
            <CardHeader className="border-b border-border">
              <CardTitle className="font-display text-xl">Messagerie</CardTitle>
              <CardDescription>Entre {parcel.sender_name} & {parcel.traveler_name}</CardDescription>
            </CardHeader>
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 && <p className="text-sm text-muted-foreground text-center mt-6">Aucun message. Dites bonjour 👋</p>}
              {messages.map((m) => {
                const mine = m.sender_id === user.id;
                return (
                  <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`} data-testid={`message-${m.id}`}>
                    <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${mine ? "bg-primary text-primary-foreground rounded-br-md" : "bg-secondary text-secondary-foreground rounded-bl-md"}`}>
                      <div className="text-[10px] opacity-80 mb-0.5">{m.sender_name}</div>
                      {m.content}
                    </div>
                  </div>
                );
              })}
            </div>
            <form onSubmit={sendMessage} className="p-3 border-t border-border flex gap-2">
              <Input value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Écrire un message…" data-testid="chat-input" />
              <Button type="submit" size="icon" data-testid="chat-send"><Send className="w-4 h-4" /></Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Item({ label, value, accent }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className={`font-medium ${accent ? "text-accent font-display text-xl font-bold" : ""}`}>{value}</div>
    </div>
  );
}
function Row({ k, v, bold }) {
  return (
    <div className={`flex justify-between ${bold ? "font-display font-bold text-lg" : ""}`}>
      <span className="text-muted-foreground">{k}</span><span>{v}</span>
    </div>
  );
}

function PaymentPanel({ id, onPaid }) {
  const [method, setMethod] = useState("card");
  const [card, setCard] = useState({ number: "", exp: "", cvc: "" });
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);

  async function pay() {
    setLoading(true);
    try {
      await api.post(`/parcels/${id}/pay`, {
        method,
        card_number: card.number || undefined,
        card_exp: card.exp || undefined,
        card_cvc: card.cvc || undefined,
        phone_number: phone || undefined,
      });
      toast.success("Paiement reçu (séquestre)");
      await onPaid();
    } catch (e) { toast.error(formatApiError(e)); }
    finally { setLoading(false); }
  }

  return (
    <div className="space-y-4">
      <RadioGroup value={method} onValueChange={setMethod} className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { v: "card", l: "Carte", icon: <CreditCard className="w-4 h-4" />, color: "" },
          { v: "orange_money", l: "Orange", icon: <Smartphone className="w-4 h-4" />, color: "bg-[#FF7900]/10 border-[#FF7900]/40" },
          { v: "mtn_money", l: "MTN", icon: <Smartphone className="w-4 h-4" />, color: "bg-[#FFCC00]/10 border-[#FFCC00]/40" },
          { v: "wave", l: "Wave", icon: <Smartphone className="w-4 h-4" />, color: "bg-[#1DC8FF]/10 border-[#1DC8FF]/40" },
        ].map((o) => (
          <label key={o.v} className={`cursor-pointer rounded-xl border ${o.color || "border-border"} p-3 text-sm flex items-center gap-2 has-[:checked]:border-accent has-[:checked]:bg-accent/5`}>
            <RadioGroupItem value={o.v} className="sr-only" data-testid={`pay-method-${o.v}`} />
            {o.icon}{o.l}
          </label>
        ))}
      </RadioGroup>

      {method === "card" ? (
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="sm:col-span-3"><Label>Numéro de carte</Label><Input placeholder="4242 4242 4242 4242" value={card.number} onChange={(e) => setCard({ ...card, number: e.target.value })} data-testid="card-number" /></div>
          <div><Label>Exp.</Label><Input placeholder="MM/AA" value={card.exp} onChange={(e) => setCard({ ...card, exp: e.target.value })} data-testid="card-exp" /></div>
          <div><Label>CVC</Label><Input placeholder="123" value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value })} data-testid="card-cvc" /></div>
        </div>
      ) : (
        <div><Label>Numéro de téléphone Mobile Money</Label><Input placeholder="+221…" value={phone} onChange={(e) => setPhone(e.target.value)} data-testid="mobile-phone" /></div>
      )}
      <Button onClick={pay} disabled={loading} className="w-full rounded-full" data-testid="pay-submit">
        {loading ? "Paiement…" : "Payer maintenant (démo)"}
      </Button>
      <p className="text-xs text-muted-foreground">Démo : aucune transaction réelle n'est effectuée.</p>
    </div>
  );
}

function RatingPanel({ id, onDone }) {
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit() {
    setLoading(true);
    try { await api.post(`/parcels/${id}/rate`, { stars, comment }); toast.success("Merci pour votre note"); await onDone(); }
    catch (e) { toast.error(formatApiError(e)); } finally { setLoading(false); }
  }
  return (
    <div className="space-y-3">
      <Label>Notez votre voyageur</Label>
      <div className="flex gap-1" data-testid="rating-stars">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} onClick={() => setStars(n)} data-testid={`star-${n}`} aria-label={`${n} étoiles`}>
            <Star className={`w-7 h-7 ${n <= stars ? "fill-accent text-accent" : "text-muted-foreground"}`} />
          </button>
        ))}
      </div>
      <Textarea rows={2} placeholder="Commentaire (optionnel)" value={comment} onChange={(e) => setComment(e.target.value)} data-testid="rating-comment" />
      <Button onClick={submit} disabled={loading} className="rounded-full" data-testid="rating-submit">{loading ? "Envoi…" : "Envoyer la note"}</Button>
    </div>
  );
}
