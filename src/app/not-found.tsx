import Link from "next/link";

export default function NotFound() {
  return (
    <div className="panel empty-state not-found">
      <h1>That page doesn&apos;t exist</h1>
      <p>The link may be old, or the tool isn&apos;t built yet.</p>
      <Link href="/" className="btn btn-primary">
        Go to the home page
      </Link>
    </div>
  );
}
