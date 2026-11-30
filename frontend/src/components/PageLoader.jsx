/**
 * Reusable full-page loading indicator used as the Suspense fallback
 * while lazy-loaded route chunks are fetched.
 */
export default function PageLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#10251d] px-4 text-[#f5f0e6]"
    >
      <div
        aria-hidden="true"
        className="size-10 animate-spin rounded-full border-3 border-[#d9a45f]/30 border-t-[#d9a45f]"
      />
      <p className="text-sm font-medium tracking-wide text-[#c6d0c7]">Loading MessMeter...</p>
    </div>
  )
}
