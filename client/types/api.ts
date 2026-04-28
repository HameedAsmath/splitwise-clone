export type ApiResponse<T> = {
  success: true;
  data: T;
  message?: string;
};

export type ApiError = {
  success: false;
  error: {
    code: string;
    message: string;
    fields?: Record<string, string[]>;
  };
};

export type TelegramStatus = {
  linked: boolean;
  telegramUsername: string | null;
};

export type TelegramLinkToken = {
  token: string;
  deepLink: string | null;
  expiresInMinutes: number;
};

export type User = {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  createdAt?: string;
};

export type GroupMemberRole = "ADMIN" | "MEMBER";

export type GroupMember = {
  id: string;
  role: GroupMemberRole;
  joinedAt: string;
  user: User;
};

export type Group = {
  id: string;
  name: string;
  description?: string | null;
  currency: string;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  members: GroupMember[];
};

export type SplitType = "EQUAL" | "EXACT" | "PERCENTAGE";

export type ExpenseSplit = {
  id: string;
  userId: string;
  owedAmount: string;
  isPaid: boolean;
  user: User;
};

export type Expense = {
  id: string;
  title: string;
  amount: string;
  splitType: SplitType;
  category?: string | null;
  notes?: string | null;
  isSettlement: boolean;
  createdAt: string;
  updatedAt: string;
  groupId: string;
  paidById: string;
  createdById: string;
  paidBy: User;
  createdBy: User;
  splits: ExpenseSplit[];
};

export type ActivityItem = {
  id: string;
  title: string;
  label: string;
  amount: number;
  currency: string;
  isSettlement: boolean;
  myShare: number | null;
  iPaid: boolean;
  group: { id: string; name: string; currency: string };
  paidBy: User;
  createdAt: string;
};

export type Debt = {
  from: string;
  fromName: string;
  fromAvatarUrl: string | null;
  to: string;
  toName: string;
  toAvatarUrl: string | null;
  amount: number;
};

export type MemberBalance = {
  userId: string;
  name: string;
  avatarUrl: string | null;
  netBalance: number;
};

export type GroupBalances = {
  memberBalances: MemberBalance[];
  debts: Debt[];
  isSimplified: boolean;
};

export type OverallBalances = {
  totalOwed: number;
  totalOwedToYou: number;
  groups: {
    group: { id: string; name: string; currency: string };
    netBalance: number;
    debts: Debt[];
  }[];
};
