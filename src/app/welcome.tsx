export function Welcome({ signOut }: { signOut: () => Promise<void> }) {
  return (
    <main className="px-5 py-10 sm:px-16 sm:py-20">
      <h1 className="font-ja text-5xl font-semibold sm:text-7xl">Utakan</h1>
      <p lang="ja" className="mt-6 font-ja text-2xl font-semibold">
        歌で漢字を覚える
      </p>
      <p className="mt-2 text-ink-soft">
        Learn kanji from Japanese songs you love.
      </p>
      <form action={signOut} className="mt-10">
        <button className="min-h-12 rounded-full border border-ink px-6">
          Sign out
        </button>
      </form>
    </main>
  );
}
