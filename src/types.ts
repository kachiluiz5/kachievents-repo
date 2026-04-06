export interface Ticket {
  name: string;
  description: string;
  price: string;
  requiresApproval: boolean;
  status?: "available" | "sold-out";
}

export interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
  image?: string;
  type: string;
  isPast: boolean;
  tickets?: Ticket[];
  paymentLink?: string;
  registrationsCount?: number;
}

export interface Subscription {
  id: string;
  email: string;
  createdAt: string;
}
