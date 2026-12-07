import { SIGN_IN_PATH } from "@/lib/constants";
import { signOut } from "@/server/auth/auth";

export async function GET() {
  await signOut({ redirectTo: SIGN_IN_PATH });
}
