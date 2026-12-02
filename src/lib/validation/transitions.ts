import { createAdminClient } from "@/lib/supabase/admin";
import type {
  ValidationRequest,
  ValidationRequestUpdate,
  ValidationStatus,
} from "@/lib/supabase/types";
import { mapValidationRequest } from "@/lib/validation/map-request";

export async function advanceValidationRequest(input: {
  requestId: string;
  from: ValidationStatus[];
  patch: ValidationRequestUpdate;
}): Promise<ValidationRequest | null> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("validation_requests")
      .update(input.patch)
      .eq("id", input.requestId)
      .in("status", input.from)
      .select("*")
      .maybeSingle();
    if (error) {
      console.error("[validation] transition failed", error.message);
      return null;
    }
    return mapValidationRequest((data ?? null) as Record<string, unknown> | null);
  } catch (error) {
    console.error(
      "[validation] transition failed",
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}
