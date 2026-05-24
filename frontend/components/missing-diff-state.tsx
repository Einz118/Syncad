export function MissingDiffState() {
  return (
    <main className="mx-auto max-w-[960px] px-4 py-10 md:px-6">
      <section className="rounded-md border border-[#2a313c] bg-[#101620] p-6">
        <h1 className="text-xl font-semibold">This pull request cannot produce a CAD diff yet.</h1>
        <p className="mt-2 text-sm text-[#8b949e]">
          A CAD review needs mechanical revisions on both the target branch and the source branch. Upload a baseline mechanical file,
          commit the revised mechanical file on a branch, then open the pull request again.
        </p>
      </section>
    </main>
  );
}
