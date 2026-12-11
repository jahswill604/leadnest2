import { SignIn } from "@clerk/nextjs";
import AuthShell from "@/components/AuthShell";

export const metadata = { title: "Log in" };

export default function SignInPage() {
  return (
    <AuthShell heading="Welcome back. Your leads are waiting.">
      <SignIn />
    </AuthShell>
  );
}
