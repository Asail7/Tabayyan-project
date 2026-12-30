import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** Server client for route handlers: acts as the signed-in user, so RLS still applies. */
export async function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase environment variables are missing");

  const store = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // called from a context where cookies cannot be written; safe to ignore
        }
      },
    },
  });
}
