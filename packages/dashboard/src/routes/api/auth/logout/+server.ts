import { json } from "@sveltejs/kit";

export async function POST({
  cookies,
}: {
  cookies: { delete: (name: string, options?: { path?: string }) => void };
}) {
  // Delete the session cookie
  cookies.delete("session", { path: "/" });

  // Redirect to login page
  throw json({ success: true }, { status: 200 });
}
