import { redirect } from "next/navigation";
import NewListingForm from "@/components/NewListingForm";
import { getCurrentUser } from "@/lib/auth";

export default async function NewListingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/listings/new");
  if (user.role === "MODERATOR") redirect("/mod");
  return <NewListingForm />;
}
