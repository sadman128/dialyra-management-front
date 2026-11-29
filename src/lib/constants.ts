export interface CountryCodeItem {
  code: string;
  country: string;
  label: string;
}

export const COUNTRY_CODES: CountryCodeItem[] = [
  { code: "+880", country: "Bangladesh", label: "BD (+880)" },
  { code: "+1", country: "United States / Canada", label: "US/CA (+1)" },
  { code: "+44", country: "United Kingdom", label: "GB (+44)" },
  { code: "+91", country: "India", label: "IN (+91)" },
  { code: "+971", country: "United Arab Emirates", label: "AE (+971)" },
  { code: "+966", country: "Saudi Arabia", label: "SA (+966)" },
  { code: "+65", country: "Singapore", label: "SG (+65)" },
  { code: "+60", country: "Malaysia", label: "MY (+60)" },
  { code: "+61", country: "Australia", label: "AU (+61)" },
  { code: "+49", country: "Germany", label: "DE (+49)" },
  { code: "+33", country: "France", label: "FR (+33)" },
  { code: "+81", country: "Japan", label: "JP (+81)" },
  { code: "+86", country: "China", label: "CN (+86)" },
  { code: "+92", country: "Pakistan", label: "PK (+92)" },
];
