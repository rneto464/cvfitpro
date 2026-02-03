export interface CreditPackage {
  id: string;
  name: string;
  credits: number;
  price_cents: number;
  price_brl: string;
  features: string[];
  popular?: boolean;
  one_time_only?: boolean;
}

export const CREDIT_PACKAGES: CreditPackage[] = [
  {
    id: "test",
    name: "Teste",
    credits: 3,
    price_cents: 299,
    price_brl: "2,99",
    features: [
      "3 créditos",
      "1 otimização completa",
      "Sem cover letter",
    ],
    one_time_only: true,
  },
  {
    id: "basic",
    name: "Básico",
    credits: 20,
    price_cents: 990,
    price_brl: "9,90",
    features: [
      "20 créditos",
      "~7 otimizações",
      "Cover letter opcional",
      "Economize 33%",
    ],
  },
  {
    id: "popular",
    name: "Popular",
    credits: 60,
    price_cents: 2990,
    price_brl: "29,90",
    features: [
      "60 créditos",
      "~20 otimizações",
      "Cover letter incluída",
      "Economize 50%",
    ],
    popular: true,
  },
  {
    id: "pro",
    name: "Pro",
    credits: 200,
    price_cents: 6990,
    price_brl: "69,90",
    features: [
      "200 créditos",
      "~66 otimizações",
      "Cover letter incluída",
      "Economize 66%",
    ],
  },
];

export interface CheckoutSession {
  billing_id: string;
  payment_url: string;
}

export interface WebhookPayload {
  id: string;
  status: "pending" | "approved" | "cancelled";
  amount: number;
  metadata?: {
    user_id: string;
    package_id: string;
    credits: number;
  };
}
