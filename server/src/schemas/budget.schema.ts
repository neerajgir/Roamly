import { number, z } from "zod";
import { activitySchema } from "./itinerary.schema.js";

export const expensesSchema = z.object({
  transportation: z.number().int().nonnegative(),
  accommodation: z.number().int().nonnegative(),
  food: z.number().int().nonnegative(),
  activities: z.number().int().nonnegative(),
  shopping: z.number().int().nonnegative(),
  miscellaneous: z.number().int().nonnegative(),
});

export const activityCostSchema = z.object({
  activityNumber: z.number().int().positive(),
  expenses: expensesSchema,
});

export const budgetSchema = z.object({
  dailyCosts: z.array(
    z.object({
      day: z.number().int().positive(),
      otherExpenses: expensesSchema,
      activityCosts: z.array(activityCostSchema),
    }),
  ),
});

export const budgetResultSchema = z.object({
  estimated: z.number().nonnegative(),
  budgetBreakdown: z.array(
    z.object({
      name: z.string(),
      value: z.number().nonnegative(),
    }),
  ),
  itinerary: z.array(
    z.object({
      day: number().int().positive(),
      date: z.iso.date(),
      title: z.string(),
      transport: z.string(),
      estimatedCost: z.number().nonnegative(),

      activities: z.array(
        activitySchema.extend({
          estimatedCost: z.number().nonnegative(),
        }),
      ),
    }),
  ),
});

export type BudgetData = z.infer<typeof budgetResultSchema>