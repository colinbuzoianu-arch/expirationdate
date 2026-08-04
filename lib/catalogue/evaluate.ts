import type { IntakeAnswers, TriggerPredicate } from "./types";

/**
 * Pure function, no side effects. Fail closed: an unrecognised predicate
 * shape (a malformed catalogue entry) returns false, not true — a broken
 * trigger should produce fewer obligations, never more.
 */
export function evaluateTrigger(trigger: TriggerPredicate, answers: IntakeAnswers): boolean {
  if (trigger === null || typeof trigger !== "object") {
    return false;
  }

  if ("always" in trigger) {
    return trigger.always === true;
  }

  if ("and" in trigger) {
    return trigger.and.every((sub) => evaluateTrigger(sub, answers));
  }

  if ("or" in trigger) {
    return trigger.or.some((sub) => evaluateTrigger(sub, answers));
  }

  if ("field" in trigger) {
    const value = answers[trigger.field];

    if ("equals" in trigger) {
      return value === trigger.equals;
    }

    if ("includes" in trigger) {
      return Array.isArray(value) && value.includes(trigger.includes);
    }

    if ("gte" in trigger || "lte" in trigger) {
      if (typeof value !== "number") return false;
      if (trigger.gte !== undefined && value < trigger.gte) return false;
      if (trigger.lte !== undefined && value > trigger.lte) return false;
      return true;
    }

    // A `field` predicate with no recognised comparator — malformed, fail closed.
    return false;
  }

  // Completely unrecognised shape — malformed, fail closed.
  return false;
}
