export type SignupInput = {
  name: string;
  email: string;
  password: string;
  role?: string;
};
export type CreateEventInput = {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
  organizer_id: number;
};
