import { redirect } from "next/navigation";

/** Legacy URL — root is now the landing page */
export default function LandingRedirect() {
  redirect("/");
}
