'use client';

export default function ErrorPage() {
  return (
    <>
      <h1>Could not load this page</h1>
      <p className="notice" role="alert">
        The data service did not respond.
      </p>
      {/* A full reload, because the failed data was fetched on the server. */}
      <button type="button" onClick={() => window.location.reload()}>
        Try again
      </button>
    </>
  );
}
