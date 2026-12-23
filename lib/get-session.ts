import { cookies } from "next/headers";
import { COOKIE_NAME, verifyToken } from "./auth";

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.name;

  if (!token) {
    return null;
  }

  const payload = await verifyToken(token);
  return payload;
}
