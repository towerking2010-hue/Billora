import { redirect } from "next/navigation";

export default function EmailPage() {
  redirect("/documents?source=email");
}
