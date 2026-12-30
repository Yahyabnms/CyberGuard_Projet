export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): string | null {
  if (!email.trim()) return "L’adresse e-mail est obligatoire.";
  if (!EMAIL_REGEX.test(email.trim())) return "Saisissez une adresse e-mail valide.";
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return "Le mot de passe est obligatoire.";
  if (password.length < 8) return "Le mot de passe doit contenir au moins 8 caractères.";
  if (!/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    return "Le mot de passe doit contenir une majuscule et un chiffre.";
  }
  return null;
}

export function validatePasswordConfirmation(
  password: string,
  confirmPassword: string,
) {
  if (!confirmPassword) return "Confirmez votre mot de passe.";
  if (password !== confirmPassword) return "Les mots de passe ne correspondent pas.";
  return null;
}
