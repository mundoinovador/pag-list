import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function limparNomePasta(email: string): string {
  return email.replace("@", "_").replace(/\./g, "_");
}
