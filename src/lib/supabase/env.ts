/**
 * Supabase settings, checked once. A missing or malformed URL (a typo in
 * .env.local, a pasted placeholder) disables Supabase with a clear warning
 * instead of crashing the page: the site then renders from fallback.ts.
 */

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const rawKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

function validUrl(value: string) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export const supabaseUrl = validUrl(rawUrl) ? rawUrl : "";
export const supabaseAnonKey = rawKey;
export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (rawUrl && !supabaseUrl) {
  console.warn(
    `[supabase] NEXT_PUBLIC_SUPABASE_URL is not a valid URL ("${rawUrl.slice(0, 60)}"). ` +
      `Expected something like https://abcdefgh.supabase.co. Using built-in content instead.`
  );
}
