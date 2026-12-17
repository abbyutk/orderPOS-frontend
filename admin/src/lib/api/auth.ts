import { api } from "@/lib/api/client";

export async function login(email: string, password: string) {
  const form = new FormData();
  form.append("email", email);
  form.append("password", password);
  const { data } = await api.post<{ token: string }>("/auth/login", form);
  return data;
}

export async function register(payload: {
  name: string;
  email: string;
  phone: string;
  password: string;
}) {
  const form = new FormData();
  form.append("name", payload.name);
  form.append("email", payload.email);
  form.append("phone", payload.phone);
  form.append("password", payload.password);
  const { data } = await api.post("/auth/register", form);
  return data;
}
