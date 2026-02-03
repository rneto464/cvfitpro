import { supabaseAdmin } from "./supabase";
import { Database } from "@/types/database";

type User = Database["public"]["Tables"]["users"]["Row"];
type Analysis = Database["public"]["Tables"]["analyses"]["Row"];
type Optimization = Database["public"]["Tables"]["optimizations"]["Row"];
type CreditTransaction =
  Database["public"]["Tables"]["credit_transactions"]["Row"];

// ===== USER QUERIES =====

export async function getUserByClerkId(
  clerkId: string
): Promise<User | null> {
  const { data, error } = await supabaseAdmin
    .from("users")
    .select("*")
    .eq("clerk_id", clerkId)
    .single();

  if (error) {
    console.error("Error fetching user:", error);
    return null;
  }

  return data;
}

export async function getUserById(userId: string): Promise<User | null> {
  const { data, error } = await supabaseAdmin
    .from("users")
    .select("*")
    .eq("id", userId)
    .single();

  if (error) {
    console.error("Error fetching user:", error);
    return null;
  }

  return data;
}

export async function updateUserCredits(
  userId: string,
  credits: number
): Promise<boolean> {
  const { error } = await supabaseAdmin
    .from("users")
    .update({ credits })
    .eq("id", userId);

  if (error) {
    console.error("Error updating credits:", error);
    return false;
  }

  return true;
}

export async function incrementUserCredits(
  userId: string,
  amount: number
): Promise<boolean> {
  const user = await getUserById(userId);
  if (!user) return false;

  return updateUserCredits(userId, user.credits + amount);
}

export async function decrementUserCredits(
  userId: string,
  amount: number
): Promise<boolean> {
  const user = await getUserById(userId);
  if (!user) return false;

  const newCredits = Math.max(0, user.credits - amount);
  return updateUserCredits(userId, newCredits);
}

// ===== ANALYSIS QUERIES =====

export async function createAnalysis(
  analysis: Database["public"]["Tables"]["analyses"]["Insert"]
): Promise<Analysis | null> {
  const { data, error } = await supabaseAdmin
    .from("analyses")
    .insert(analysis)
    .select()
    .single();

  if (error) {
    console.error("Error creating analysis:", error);
    return null;
  }

  return data;
}

export async function getUserAnalyses(userId: string): Promise<Analysis[]> {
  const { data, error } = await supabaseAdmin
    .from("analyses")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching analyses:", error);
    return [];
  }

  return data;
}

// ===== OPTIMIZATION QUERIES =====

export async function createOptimization(
  optimization: Database["public"]["Tables"]["optimizations"]["Insert"]
): Promise<Optimization | null> {
  const { data, error } = await supabaseAdmin
    .from("optimizations")
    .insert(optimization)
    .select()
    .single();

  if (error) {
    console.error("Error creating optimization:", error);
    return null;
  }

  return data;
}

export async function getUserOptimizations(
  userId: string
): Promise<Optimization[]> {
  const { data, error } = await supabaseAdmin
    .from("optimizations")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching optimizations:", error);
    return [];
  }

  return data;
}

// ===== CREDIT TRANSACTION QUERIES =====

export async function createCreditTransaction(
  transaction: Database["public"]["Tables"]["credit_transactions"]["Insert"]
): Promise<CreditTransaction | null> {
  const { data, error } = await supabaseAdmin
    .from("credit_transactions")
    .insert(transaction)
    .select()
    .single();

  if (error) {
    console.error("Error creating transaction:", error);
    return null;
  }

  return data;
}

export async function updateTransactionStatus(
  billingId: string,
  status: "pending" | "completed" | "failed" | "refunded"
): Promise<boolean> {
  const { error } = await supabaseAdmin
    .from("credit_transactions")
    .update({ status })
    .eq("billing_id", billingId);

  if (error) {
    console.error("Error updating transaction:", error);
    return false;
  }

  return true;
}

export async function getTransactionByBillingId(
  billingId: string
): Promise<CreditTransaction | null> {
  const { data, error } = await supabaseAdmin
    .from("credit_transactions")
    .select("*")
    .eq("billing_id", billingId)
    .single();

  if (error) {
    console.error("Error fetching transaction:", error);
    return null;
  }

  return data;
}

export async function canBuyTestPackage(userId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.rpc("can_buy_test_package", {
    p_user_id: userId,
  });

  if (error) {
    console.error("Error checking test package:", error);
    return false;
  }

  return data;
}
