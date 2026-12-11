import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";

import { getOptionalUser } from "@/server/auth/session";

type AuthSwitchProps = { signedIn: ReactNode; signedOut: ReactNode };

async function ResolvedSwitch({ signedIn, signedOut }: AuthSwitchProps) {
  await connection();
  const user = await getOptionalUser();
  return <>{user ? signedIn : signedOut}</>;
}

export function AuthSwitch(props: AuthSwitchProps) {
  return (
    <Suspense fallback={props.signedOut}>
      <ResolvedSwitch {...props} />
    </Suspense>
  );
}
