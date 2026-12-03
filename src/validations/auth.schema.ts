import { z } from "zod";

export const registerSchema = z
  .object({
    email: z.string().trim().email("Valid email is required").max(255),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password is too long"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    fullName: z.string().trim().min(2, "Full name is required").max(120),
    phone: z.string().trim().min(5, "Valid phone number is required").max(40),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: "You must accept the terms and conditions" }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

export const recoverPasswordSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  phone: z.string().trim().min(5, "Valid phone number is required").max(40),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RecoverPasswordInput = z.infer<typeof recoverPasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
