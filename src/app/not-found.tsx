import type { Metadata } from "next";
import Link from "next/link";
import { buttonCls, Card } from "./ui";

export const metadata: Metadata = { title: "Seite nicht gefunden · Plan4JU" };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md">
      <Card title="Diese Seite gibt es nicht.">
        <p className="mb-4">Der Link ist veraltet oder vertippt.</p>
        <Link href="/" className={buttonCls}>Zur Startseite</Link>
      </Card>
    </div>
  );
}
