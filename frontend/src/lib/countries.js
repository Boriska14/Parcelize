// ISO country code -> { name, flag, idDocType }
// idDocType: passport (UE/sensible), cni (Afrique de l'Ouest), titre_sejour (hors UE résident étranger - selectable)

export const COUNTRIES = [
  { code: "FR", name: "France", flag: "🇫🇷", region: "EU" },
  { code: "BE", name: "Belgique", flag: "🇧🇪", region: "EU" },
  { code: "CH", name: "Suisse", flag: "🇨🇭", region: "EU_SENSITIVE" },
  { code: "DE", name: "Allemagne", flag: "🇩🇪", region: "EU" },
  { code: "ES", name: "Espagne", flag: "🇪🇸", region: "EU" },
  { code: "IT", name: "Italie", flag: "🇮🇹", region: "EU" },
  { code: "PT", name: "Portugal", flag: "🇵🇹", region: "EU" },
  { code: "GB", name: "Royaume-Uni", flag: "🇬🇧", region: "EU_SENSITIVE" },
  { code: "CA", name: "Canada", flag: "🇨🇦", region: "NON_EU" },
  { code: "US", name: "États-Unis", flag: "🇺🇸", region: "NON_EU" },
  { code: "SN", name: "Sénégal", flag: "🇸🇳", region: "AFRICA_WEST" },
  { code: "CI", name: "Côte d'Ivoire", flag: "🇨🇮", region: "AFRICA_WEST" },
  { code: "ML", name: "Mali", flag: "🇲🇱", region: "AFRICA_WEST" },
  { code: "BF", name: "Burkina Faso", flag: "🇧🇫", region: "AFRICA_WEST" },
  { code: "GN", name: "Guinée", flag: "🇬🇳", region: "AFRICA_WEST" },
  { code: "TG", name: "Togo", flag: "🇹🇬", region: "AFRICA_WEST" },
  { code: "BJ", name: "Bénin", flag: "🇧🇯", region: "AFRICA_WEST" },
  { code: "CM", name: "Cameroun", flag: "🇨🇲", region: "AFRICA" },
  { code: "MA", name: "Maroc", flag: "🇲🇦", region: "AFRICA" },
  { code: "DZ", name: "Algérie", flag: "🇩🇿", region: "AFRICA" },
  { code: "TN", name: "Tunisie", flag: "🇹🇳", region: "AFRICA" },
];

export const COUNTRY_BY_CODE = Object.fromEntries(COUNTRIES.map((c) => [c.code, c]));

export function countryLabel(code) {
  const c = COUNTRY_BY_CODE[code];
  return c ? `${c.flag} ${c.name}` : code;
}

// Returns the required ID doc type based on country region.
// If user is "hors UE résident étranger", we offer titre_sejour explicitly.
export function suggestedDocType(countryCode) {
  const c = COUNTRY_BY_CODE[countryCode];
  if (!c) return "passport";
  if (c.region === "AFRICA_WEST") return "cni";
  if (c.region === "EU" || c.region === "EU_SENSITIVE") return "passport";
  return "titre_sejour"; // non-EU residents
}

export const DOC_TYPES = [
  { value: "passport", label: "Passeport (UE / pays sensible)" },
  { value: "cni", label: "Carte Nationale d'Identité (Afrique de l'Ouest)" },
  { value: "titre_sejour", label: "Titre de séjour (résident étranger hors UE)" },
];

export const PARCEL_TYPES = [
  { value: "documents", label: "Documents" },
  { value: "vetements", label: "Vêtements" },
  { value: "electronique", label: "Électronique" },
  { value: "nourriture", label: "Nourriture" },
  { value: "autres", label: "Autres" },
];
