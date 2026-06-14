import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, formatApiError } from "../lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Checkbox } from "../components/ui/checkbox";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "../components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Badge } from "../components/ui/badge";
import { COUNTRIES, COUNTRY_BY_CODE, countryLabel, PARCEL_TYPES, DOC_TYPES, suggestedDocType } from "../lib/countries";
import { toast } from "sonner";
import { AlertTriangle, Upload, EyeOff, ShieldCheck, ArrowRight } from "lucide-react";

const MAX_PHOTO_DIM = 1280;

async function compressImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const ratio = Math.min(1, MAX_PHOTO_DIM / Math.max(img.width, img.height));
      const w = Math.round(img.width * ratio);
      const h = Math.round(img.height * ratio);
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.78));
    };
    img.onerror = reject;
    img.src = url;
  });
}

export default function SendParcel() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState(null);
  const [legalOpen, setLegalOpen] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    type: "documents",
    weight_kg: 1,
    photo_b64: "",
    photo_blurred: false,
    description: "",
    recipient_name: "",
    recipient_phone: "",
    recipient_id_number: "",
    sender_id_doc_type: "passport",
    sender_id_number: "",
    consent_identity: false,
    consent_legal: false,
  });

  function upd(k, v) { setForm((f) => ({ ...f, [k]: v })); }

  useEffect(() => {
    let mounted = true;
    api.get(`/trips/${tripId}`)
      .then((r) => {
        if (!mounted) return;
        setTrip(r.data);
        setForm((f) => ({ ...f, sender_id_doc_type: suggestedDocType(r.data.from_country) }));
      })
      .catch((e) => {
        if (!mounted) return;
        toast.error(formatApiError(e));
        navigate("/trips");
      });
    return () => { mounted = false; };
  }, [tripId, navigate]);

  const subtotal = useMemo(() => {
    if (!trip) return 0;
    return Math.round(parseFloat(form.weight_kg || 0) * trip.price_per_kg * 100) / 100;
  }, [trip, form.weight_kg]);
  const serviceFee = useMemo(() => Math.round(Math.max(5, subtotal * 0.05) * 100) / 100, [subtotal]);
  const total = useMemo(() => Math.round((subtotal + serviceFee) * 100) / 100, [subtotal, serviceFee]);

  async function onPhoto(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const b64 = await compressImage(f);
      upd("photo_b64", b64);
    } catch {
      toast.error("Impossible de lire l'image");
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!form.photo_b64) { toast.error("Photo du colis obligatoire"); return; }
    if (!form.consent_identity || !form.consent_legal) { toast.error("Veuillez accepter les conditions"); return; }
    setSubmitting(true);
    try {
      const r = await api.post("/parcels", {
        trip_id: tripId,
        ...form,
        weight_kg: parseFloat(form.weight_kg),
      });
      toast.success("Demande créée. Procédez au paiement.");
      navigate(`/mission/${r.data.id}`);
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setSubmitting(false);
    }
  }

  if (!trip) return <div className="pt-24 text-center text-muted-foreground">Chargement…</div>;

  return (
    <div className="pt-24 pb-12 max-w-3xl mx-auto px-4">
      {/* Legal warning modal */}
      <Dialog open={legalOpen} onOpenChange={setLegalOpen}>
        <DialogContent data-testid="legal-modal">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-destructive" /> Avertissement légal
            </DialogTitle>
            <DialogDescription>
              Avant de créer votre demande, vous reconnaissez que les objets suivants <strong>sont strictement interdits</strong> :
            </DialogDescription>
          </DialogHeader>
          <ul className="text-sm space-y-1 list-disc pl-5 text-foreground">
            <li>Armes, munitions, explosifs</li>
            <li>Drogues, substances illicites</li>
            <li>Espèces &gt; 1 000 € sans déclaration douanière</li>
            <li>Produits soumis à embargo</li>
          </ul>
          <DialogFooter>
            <Button onClick={() => setLegalOpen(false)} className="rounded-full" data-testid="legal-accept">J'ai compris</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Card data-testid="send-parcel-card">
        <CardHeader>
          <Badge variant="outline" className="rounded-full uppercase tracking-[0.2em] text-[10px] w-fit">
            {countryLabel(trip.from_country)} <ArrowRight className="inline w-3 h-3 mx-1" /> {countryLabel(trip.to_country)}
          </Badge>
          <CardTitle className="font-display text-3xl mt-2">Envoyer un colis avec {trip.traveler_name}</CardTitle>
          <CardDescription>Tarif : {trip.price_per_kg} €/kg • Capacité dispo : {trip.weight_available_kg} kg</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-6">
            {/* Parcel info */}
            <section className="space-y-4">
              <h3 className="font-display text-xl font-bold">Le colis</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label>Type de colis</Label>
                  <Select value={form.type} onValueChange={(v) => upd("type", v)}>
                    <SelectTrigger data-testid="parcel-type"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {PARCEL_TYPES.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Poids (kg)</Label>
                  <Input type="number" min="0.1" step="0.1" required value={form.weight_kg} onChange={(e) => upd("weight_kg", e.target.value)} data-testid="parcel-weight" />
                </div>
              </div>
              <div>
                <Label>Description (optionnel)</Label>
                <Textarea rows={2} value={form.description} onChange={(e) => upd("description", e.target.value)} data-testid="parcel-description" />
              </div>
              <div>
                <Label>Photo du colis (obligatoire)</Label>
                <div className="flex items-center gap-4">
                  <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary hover:bg-muted border border-border text-sm" data-testid="photo-upload-label">
                    <Upload className="w-4 h-4" /> Téléverser
                    <input type="file" accept="image/*" className="hidden" onChange={onPhoto} data-testid="photo-input" />
                  </label>
                  {form.photo_b64 && (
                    <div className="relative h-20 w-20 rounded-xl overflow-hidden border border-border">
                      <img src={form.photo_b64} alt="aperçu" className={`w-full h-full object-cover ${form.photo_blurred ? "blur-md" : ""}`} />
                    </div>
                  )}
                </div>
                <label className="flex items-center gap-2 mt-3 text-sm cursor-pointer">
                  <Checkbox checked={form.photo_blurred} onCheckedChange={(v) => upd("photo_blurred", !!v)} data-testid="photo-blur-checkbox" />
                  <EyeOff className="w-4 h-4 text-muted-foreground" />
                  Flouter la photo pour la confidentialité
                </label>
              </div>
            </section>

            {/* Cost preview */}
            <section className="rounded-2xl border border-border bg-secondary/40 p-5" data-testid="cost-preview">
              <div className="flex justify-between text-sm"><span>Sous-total ({form.weight_kg} kg × {trip.price_per_kg} €)</span><span>{subtotal.toFixed(2)} €</span></div>
              <div className="flex justify-between text-sm"><span>Frais de service (5%, min. 5 €)</span><span>{serviceFee.toFixed(2)} €</span></div>
              <div className="border-t border-border mt-3 pt-3 flex justify-between font-display text-xl font-bold">
                <span>Total estimé</span>
                <span className="text-accent" data-testid="cost-total">{total.toFixed(2)} €</span>
              </div>
            </section>

            {/* Recipient */}
            <section className="space-y-4">
              <h3 className="font-display text-xl font-bold">Personne qui récupère le colis</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label>Nom complet</Label>
                  <Input required value={form.recipient_name} onChange={(e) => upd("recipient_name", e.target.value)} data-testid="recipient-name" />
                </div>
                <div>
                  <Label>Téléphone (avec indicatif)</Label>
                  <Input required placeholder="+221…" value={form.recipient_phone} onChange={(e) => upd("recipient_phone", e.target.value)} data-testid="recipient-phone" />
                </div>
                <div className="sm:col-span-2">
                  <Label>Pièce d'identité locale (CNI ou passeport)</Label>
                  <Input required value={form.recipient_id_number} onChange={(e) => upd("recipient_id_number", e.target.value)} data-testid="recipient-id" />
                  <p className="text-xs text-muted-foreground mt-1">Ce numéro est chiffré et masqué dans l'historique.</p>
                </div>
              </div>
            </section>

            {/* Sender identity */}
            <section className="space-y-4">
              <h3 className="font-display text-xl font-bold">Votre identité</h3>
              <p className="text-sm text-muted-foreground">
                Suggéré pour <strong>{countryLabel(trip.from_country)}</strong> : {DOC_TYPES.find((d) => d.value === suggestedDocType(trip.from_country))?.label}
              </p>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label>Type de document</Label>
                  <Select value={form.sender_id_doc_type} onValueChange={(v) => upd("sender_id_doc_type", v)}>
                    <SelectTrigger data-testid="sender-doc-type"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {DOC_TYPES.map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Numéro</Label>
                  <Input required value={form.sender_id_number} onChange={(e) => upd("sender_id_number", e.target.value)} data-testid="sender-id-number" />
                </div>
              </div>
            </section>

            {/* Consents */}
            <Alert>
              <ShieldCheck className="w-4 h-4" />
              <AlertTitle>Confidentialité</AlertTitle>
              <AlertDescription>
                Vos numéros d'identité ne sont jamais affichés publiquement. Ils servent uniquement à la vérification.
              </AlertDescription>
            </Alert>

            <div className="space-y-3">
              <label className="flex items-start gap-2 text-sm cursor-pointer">
                <Checkbox checked={form.consent_identity} onCheckedChange={(v) => upd("consent_identity", !!v)} data-testid="consent-identity" />
                <span>J'accepte que mon identité soit vérifiée avant validation de la mission.</span>
              </label>
              <label className="flex items-start gap-2 text-sm cursor-pointer">
                <Checkbox checked={form.consent_legal} onCheckedChange={(v) => upd("consent_legal", !!v)} data-testid="consent-legal" />
                <span>Je certifie que le colis ne contient ni armes, ni drogues, ni espèces &gt; 1 000 € non déclarées.</span>
              </label>
            </div>

            <Button type="submit" disabled={submitting} className="w-full rounded-full" data-testid="submit-parcel-button">
              {submitting ? "Création…" : `Valider et payer ${total.toFixed(2)} €`}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
