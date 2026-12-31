export type TransactionType = "income" | "expense";
export type GoalPeriod = "monthly" | "yearly";
export type GoalKind = "financial" | "milestone";
export type RecurringFrequency =
  | "weekly"
  | "biweekly"
  | "semimonthly"
  | "monthly"
  | "yearly";
export type LoanStatus = "active" | "paid_off";
export type SavingsEntryKind = "deposit" | "withdrawal";
export type TaskStatus = "open" | "completed";

export interface TransactionRow extends Record<string, unknown> {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
  notes: string | null;
  occurred_on: string;
  recurring_id?: string | null;
  loan_id?: string | null;
  is_auto?: boolean;
  created_at: string;
}

export interface GoalRow extends Record<string, unknown> {
  id: string;
  user_id: string;
  period: GoalPeriod;
  kind: GoalKind;
  title: string;
  target_value: number;
  current_value: number;
  unit: string;
  target_period: string;
  completed_at: string | null;
  created_at: string;
}

export interface RecurringTransactionRow extends Record<string, unknown> {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
  notes: string | null;
  frequency: RecurringFrequency;
  start_date: string;
  next_run_date: string;
  end_date: string | null;
  anchor_day: number | null;
  active: boolean;
  last_run_at: string | null;
  created_at: string;
}

export interface LoanRow extends Record<string, unknown> {
  id: string;
  user_id: string;
  name: string;
  lender: string | null;
  principal_amount: number;
  current_balance: number;
  interest_rate: number;
  monthly_payment: number;
  due_day: number;
  next_payment_date: string;
  auto_pay: boolean;
  category: string;
  status: LoanStatus;
  notes: string | null;
  created_at: string;
}

export interface SavingsAccountRow extends Record<string, unknown> {
  id: string;
  user_id: string;
  name: string;
  institution: string | null;
  current_balance: number;
  target_amount: number | null;
  interest_rate: number;
  auto_save_enabled: boolean;
  auto_save_amount: number;
  auto_save_frequency: RecurringFrequency | null;
  next_auto_save_date: string | null;
  anchor_day: number | null;
  notes: string | null;
  created_at: string;
}

export interface SavingsEntryRow extends Record<string, unknown> {
  id: string;
  user_id: string;
  savings_account_id: string;
  kind: SavingsEntryKind;
  amount: number;
  occurred_on: string;
  notes: string | null;
  is_auto: boolean;
  created_at: string;
}

export interface NoteRow extends Record<string, unknown> {
  id: string;
  user_id: string;
  title: string;
  content: string;
  note_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskRow extends Record<string, unknown> {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  status: TaskStatus;
  created_at: string;
  updated_at: string;
}

export interface CalendarEventRow extends Record<string, unknown> {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  event_date: string;
  created_at: string;
  updated_at: string;
}

export type Database = {
  public: {
    Tables: {
      transactions: {
        Row: TransactionRow;
        Insert: {
          id?: string;
          user_id?: string;
          type: TransactionType;
          amount: number;
          category: string;
          description: string;
          notes?: string | null;
          occurred_on: string;
          recurring_id?: string | null;
          loan_id?: string | null;
          is_auto?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: TransactionType;
          amount?: number;
          category?: string;
          description?: string;
          notes?: string | null;
          occurred_on?: string;
          recurring_id?: string | null;
          loan_id?: string | null;
          is_auto?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      goals: {
        Row: GoalRow;
        Insert: {
          id?: string;
          user_id?: string;
          period: GoalPeriod;
          kind: GoalKind;
          title: string;
          target_value: number;
          current_value?: number;
          unit?: string;
          target_period: string;
          completed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          period?: GoalPeriod;
          kind?: GoalKind;
          title?: string;
          target_value?: number;
          current_value?: number;
          unit?: string;
          target_period?: string;
          completed_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      recurring_transactions: {
        Row: RecurringTransactionRow;
        Insert: {
          id?: string;
          user_id?: string;
          type: TransactionType;
          amount: number;
          category: string;
          description: string;
          notes?: string | null;
          frequency: RecurringFrequency;
          start_date: string;
          next_run_date: string;
          end_date?: string | null;
          anchor_day?: number | null;
          active?: boolean;
          last_run_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: TransactionType;
          amount?: number;
          category?: string;
          description?: string;
          notes?: string | null;
          frequency?: RecurringFrequency;
          start_date?: string;
          next_run_date?: string;
          end_date?: string | null;
          anchor_day?: number | null;
          active?: boolean;
          last_run_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      loans: {
        Row: LoanRow;
        Insert: {
          id?: string;
          user_id?: string;
          name: string;
          lender?: string | null;
          principal_amount: number;
          current_balance: number;
          interest_rate?: number;
          monthly_payment: number;
          due_day: number;
          next_payment_date: string;
          auto_pay?: boolean;
          category?: string;
          status?: LoanStatus;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          lender?: string | null;
          principal_amount?: number;
          current_balance?: number;
          interest_rate?: number;
          monthly_payment?: number;
          due_day?: number;
          next_payment_date?: string;
          auto_pay?: boolean;
          category?: string;
          status?: LoanStatus;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      savings_accounts: {
        Row: SavingsAccountRow;
        Insert: {
          id?: string;
          user_id?: string;
          name: string;
          institution?: string | null;
          current_balance?: number;
          target_amount?: number | null;
          interest_rate?: number;
          auto_save_enabled?: boolean;
          auto_save_amount?: number;
          auto_save_frequency?: RecurringFrequency | null;
          next_auto_save_date?: string | null;
          anchor_day?: number | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          institution?: string | null;
          current_balance?: number;
          target_amount?: number | null;
          interest_rate?: number;
          auto_save_enabled?: boolean;
          auto_save_amount?: number;
          auto_save_frequency?: RecurringFrequency | null;
          next_auto_save_date?: string | null;
          anchor_day?: number | null;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      savings_entries: {
        Row: SavingsEntryRow;
        Insert: {
          id?: string;
          user_id?: string;
          savings_account_id: string;
          kind: SavingsEntryKind;
          amount: number;
          occurred_on: string;
          notes?: string | null;
          is_auto?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          savings_account_id?: string;
          kind?: SavingsEntryKind;
          amount?: number;
          occurred_on?: string;
          notes?: string | null;
          is_auto?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      notes: {
        Row: NoteRow;
        Insert: {
          id?: string;
          user_id?: string;
          title: string;
          content: string;
          note_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          content?: string;
          note_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      tasks: {
        Row: TaskRow;
        Insert: {
          id?: string;
          user_id?: string;
          title: string;
          description?: string | null;
          due_date?: string | null;
          status?: TaskStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string | null;
          due_date?: string | null;
          status?: TaskStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      calendar_events: {
        Row: CalendarEventRow;
        Insert: {
          id?: string;
          user_id?: string;
          title: string;
          description?: string | null;
          event_date: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string | null;
          event_date?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

export type Transaction = TransactionRow;
export type Goal = GoalRow;
export type RecurringTransaction = RecurringTransactionRow;
export type Loan = LoanRow;
export type SavingsAccount = SavingsAccountRow;
export type SavingsEntry = SavingsEntryRow;
export type Note = NoteRow;
export type Task = TaskRow;
export type CalendarEvent = CalendarEventRow;

export interface ActionResult<T = undefined> {
  success: boolean;
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  data?: T;
}

export interface UpcomingItem {
  id: string;
  kind: "recurring" | "loan";
  title: string;
  subtitle: string;
  type: TransactionType;
  amount: number;
  dueDate: string;
  autoPay: boolean;
}

export interface MonthlyCashflowPoint {
  month: string;
  monthIndex: number;
  monthKey: string;
  income: number;
  expenses: number;
  net: number;
  savingsRate: number;
}

export interface CategoryBreakdownPoint {
  category: string;
  amount: number;
  percentage: number;
  color: string;
}

export interface GoalSummary {
  total: number;
  completed: number;
  inProgress: number;
  completionRate: number;
  averageProgress: number;
}
