import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const registerSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password is too long."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const transactionSchema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.coerce
    .number()
    .finite("Enter a valid amount.")
    .positive("Amount must be greater than zero.")
    .max(999999999.99, "Amount exceeds supported limit."),
  category: z
    .string()
    .trim()
    .min(1, "Select or enter a category.")
    .max(60, "Category is too long."),
  description: z
    .string()
    .trim()
    .min(1, "Enter a short description.")
    .max(160, "Description is too long."),
  notes: z
    .string()
    .trim()
    .max(500, "Notes must be 500 characters or fewer.")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  occurred_on: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, "Choose a valid date."),
});

export const goalSchema = z
  .object({
    period: z.enum(["monthly", "yearly"]),
    kind: z.enum(["financial", "milestone"]),
    title: z
      .string()
      .trim()
      .min(1, "Enter a goal title.")
      .max(120, "Title is too long."),
    target_value: z.coerce
      .number()
      .finite("Enter a valid target.")
      .positive("Target must be greater than zero.")
      .max(999999999.99, "Target exceeds supported limit."),
    current_value: z.coerce
      .number()
      .finite("Enter a valid progress value.")
      .min(0, "Current value cannot be negative.")
      .max(999999999.99, "Current value exceeds supported limit.")
      .default(0),
    unit: z
      .string()
      .trim()
      .min(1, "Enter a unit (e.g. PHP, books).")
      .max(24, "Unit is too long."),
    target_period: z.string().trim(),
  })
  .superRefine((data, ctx) => {
    if (data.period === "monthly") {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(data.target_period)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["target_period"],
          message: "Monthly goals require a YYYY-MM period.",
        });
      }
    } else if (!/^\d{4}$/.test(data.target_period)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["target_period"],
        message: "Yearly goals require a YYYY period.",
      });
    }
  });

export const goalProgressSchema = z.object({
  id: z.string().uuid("Invalid goal identifier."),
  current_value: z.coerce
    .number()
    .finite("Enter a valid progress value.")
    .min(0, "Progress cannot be negative.")
    .max(999999999.99, "Value exceeds supported limit."),
});

export const goalIncrementSchema = z.object({
  id: z.string().uuid("Invalid goal identifier."),
  delta: z.coerce
    .number()
    .finite("Enter a valid increment.")
    .positive("Increment must be greater than zero.")
    .max(999999999.99, "Value exceeds supported limit."),
});

const isoDateRegex = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export const recurringSchema = z
  .object({
    type: z.enum(["income", "expense"]),
    amount: z.coerce
      .number()
      .finite("Enter a valid amount.")
      .positive("Amount must be greater than zero.")
      .max(999999999.99, "Amount exceeds supported limit."),
    category: z
      .string()
      .trim()
      .min(1, "Select or enter a category.")
      .max(60, "Category is too long."),
    description: z
      .string()
      .trim()
      .min(1, "Enter a short description.")
      .max(160, "Description is too long."),
    notes: z
      .string()
      .trim()
      .max(500, "Notes must be 500 characters or fewer.")
      .optional()
      .transform((val) => (val && val.length > 0 ? val : null)),
    frequency: z.enum(["weekly", "biweekly", "semimonthly", "monthly", "yearly"]),
    start_date: z.string().regex(isoDateRegex, "Choose a valid start date."),
    end_date: z
      .string()
      .optional()
      .transform((val) => (val && val.trim().length > 0 ? val.trim() : null))
      .refine((val) => val === null || isoDateRegex.test(val), {
        message: "Choose a valid end date.",
      }),
    active: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.end_date && data.end_date < data.start_date) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["end_date"],
        message: "End date must be on or after the start date.",
      });
    }
  });

export const loanSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a loan name.")
    .max(120, "Name is too long."),
  lender: z
    .string()
    .trim()
    .max(120, "Lender name is too long.")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  principal_amount: z.coerce
    .number()
    .finite("Enter a valid principal amount.")
    .positive("Principal must be greater than zero.")
    .max(999999999.99, "Amount exceeds supported limit."),
  current_balance: z.coerce
    .number()
    .finite("Enter a valid balance.")
    .min(0, "Balance cannot be negative.")
    .max(999999999.99, "Amount exceeds supported limit."),
  interest_rate: z.coerce
    .number()
    .finite("Enter a valid APR.")
    .min(0, "APR cannot be negative.")
    .max(100, "APR must be 100% or lower.")
    .default(0),
  monthly_payment: z.coerce
    .number()
    .finite("Enter a valid monthly payment.")
    .positive("Monthly payment must be greater than zero.")
    .max(999999999.99, "Amount exceeds supported limit."),
  due_day: z.coerce
    .number()
    .int("Choose a whole day between 1 and 31.")
    .min(1, "Due day must be between 1 and 31.")
    .max(31, "Due day must be between 1 and 31."),
  next_payment_date: z
    .string()
    .regex(isoDateRegex, "Choose a valid next payment date."),
  auto_pay: z.boolean().default(false),
  category: z
    .string()
    .trim()
    .min(1, "Select a category.")
    .max(60, "Category is too long.")
    .default("Debt & Loans"),
  notes: z
    .string()
    .trim()
    .max(500, "Notes must be 500 characters or fewer.")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

export const loanPaymentSchema = z.object({
  id: z.string().uuid("Invalid loan identifier."),
  amount: z.coerce
    .number()
    .finite("Enter a valid payment amount.")
    .positive("Payment must be greater than zero.")
    .max(999999999.99, "Amount exceeds supported limit."),
  occurred_on: z.string().regex(isoDateRegex, "Choose a valid payment date."),
  record_transaction: z.boolean().default(true),
  advance_due_date: z.boolean().default(false),
  notes: z
    .string()
    .trim()
    .max(500, "Notes must be 500 characters or fewer.")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

export const savingsAccountSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Enter a savings fund name.")
      .max(120, "Name is too long."),
    institution: z
      .string()
      .trim()
      .max(120, "Institution name is too long.")
      .optional()
      .transform((val) => (val && val.length > 0 ? val : null)),
    current_balance: z.coerce
      .number()
      .finite("Enter a valid balance.")
      .min(0, "Balance cannot be negative.")
      .max(999999999.99, "Amount exceeds supported limit.")
      .default(0),
    target_amount: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .transform((val) => {
        if (val === null || val === undefined) return null;
        if (typeof val === "string" && val.trim() === "") return null;
        return Number(val);
      })
      .refine((val) => val === null || (Number.isFinite(val) && val > 0), {
        message: "Target must be greater than zero.",
      })
      .refine((val) => val === null || val <= 999999999.99, {
        message: "Target exceeds supported limit.",
      }),
    interest_rate: z.coerce
      .number()
      .finite("Enter a valid interest rate.")
      .min(0, "Interest rate cannot be negative.")
      .max(100, "Interest rate must be 100% or lower.")
      .default(0),
    auto_save_enabled: z.boolean().default(false),
    auto_save_amount: z.coerce
      .number()
      .finite("Enter a valid auto-save amount.")
      .min(0, "Auto-save amount cannot be negative.")
      .max(999999999.99, "Amount exceeds supported limit.")
      .default(0),
    auto_save_frequency: z
      .enum(["weekly", "biweekly", "semimonthly", "monthly", "yearly"])
      .nullable()
      .default("monthly"),
    next_auto_save_date: z
      .string()
      .optional()
      .transform((val) => (val && val.trim().length > 0 ? val.trim() : null))
      .refine((val) => val === null || isoDateRegex.test(val), {
        message: "Choose a valid auto-save start date.",
      }),
    notes: z
      .string()
      .trim()
      .max(500, "Notes must be 500 characters or fewer.")
      .optional()
      .transform((val) => (val && val.length > 0 ? val : null)),
  })
  .superRefine((data, ctx) => {
    if (data.auto_save_enabled) {
      if (data.auto_save_amount <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["auto_save_amount"],
          message: "Enter an auto-save amount greater than zero.",
        });
      }
      if (!data.auto_save_frequency) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["auto_save_frequency"],
          message: "Choose an auto-save frequency.",
        });
      }
      if (!data.next_auto_save_date) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["next_auto_save_date"],
          message: "Choose a next auto-save date.",
        });
      }
    }
  });

export const savingsEntrySchema = z.object({
  savings_account_id: z.string().uuid("Invalid savings account."),
  kind: z.enum(["deposit", "withdrawal"]),
  amount: z.coerce
    .number()
    .finite("Enter a valid amount.")
    .positive("Amount must be greater than zero.")
    .max(999999999.99, "Amount exceeds supported limit."),
  occurred_on: z.string().regex(isoDateRegex, "Choose a valid date."),
  notes: z
    .string()
    .trim()
    .max(500, "Notes must be 500 characters or fewer.")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  record_transaction: z.boolean().default(false),
});

export const noteSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Enter a note title.")
    .max(160, "Title is too long."),
  content: z
    .string()
    .trim()
    .max(10000, "Note must be 10,000 characters or fewer."),
  note_date: z
    .string()
    .optional()
    .transform((val) => (val && val.trim().length > 0 ? val.trim() : null))
    .refine((val) => val === null || isoDateRegex.test(val), {
      message: "Choose a valid note date.",
    }),
});

export const taskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Enter a task title.")
    .max(160, "Title is too long."),
  description: z
    .string()
    .trim()
    .max(2000, "Description must be 2,000 characters or fewer.")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  due_date: z
    .string()
    .optional()
    .transform((val) => (val && val.trim().length > 0 ? val.trim() : null))
    .refine((val) => val === null || isoDateRegex.test(val), {
      message: "Choose a valid due date.",
    }),
  status: z.enum(["open", "completed"]).default("open"),
});

export const calendarEventSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Enter an event title.")
    .max(160, "Title is too long."),
  description: z
    .string()
    .trim()
    .max(2000, "Description must be 2,000 characters or fewer.")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  event_date: z.string().regex(isoDateRegex, "Choose a valid event date."),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type TransactionInput = z.infer<typeof transactionSchema>;
export type GoalInput = z.infer<typeof goalSchema>;
export type RecurringInput = z.infer<typeof recurringSchema>;
export type LoanInput = z.infer<typeof loanSchema>;
export type LoanPaymentInput = z.infer<typeof loanPaymentSchema>;
export type SavingsAccountInput = z.infer<typeof savingsAccountSchema>;
export type SavingsEntryInput = z.infer<typeof savingsEntrySchema>;
export type NoteInput = z.infer<typeof noteSchema>;
export type TaskInput = z.infer<typeof taskSchema>;
export type CalendarEventInput = z.infer<typeof calendarEventSchema>;
