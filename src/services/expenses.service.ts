import { db } from "@/db/db"
import { getSession } from "@/services/auth.service"

export interface AddExpensePayload {
  amount: number
  description: string
  expenseDate: Date
}

export async function addExpense(payload: AddExpensePayload): Promise<void> {
  const session = await getSession()
  if (!session) throw new Error("Not logged in — cannot record who logged this expense.")

  const { amount, description, expenseDate } = payload
  if (amount <= 0) throw new Error("Expense amount must be greater than zero.")
  if (!description.trim()) throw new Error("Expense needs a description.")

  await db.expenses.add({
    amount,
    description: description.trim(),
    expense_date: expenseDate,
    recorded_by_user_id: session.userId,
    created_at: new Date(),
    synced: false,
  })
}