export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background">
      <main className="flex flex-col items-center gap-8 text-center">
        <h1 className="text-4xl font-semibold tracking-tight text-text-primary">
          ASL Translator
        </h1>
        <p className="max-w-md text-base text-text-secondary">
          Real-time American Sign Language to text and speech.
          Powered by MediaPipe and machine learning.
        </p>
        <div className="flex gap-3">
          <span className="rounded-full bg-accent-subtle px-3 py-1 text-xs font-medium text-text-primary">
            Fingerspelling
          </span>
          <span className="rounded-full bg-accent-subtle px-3 py-1 text-xs font-medium text-text-primary">
            Word Recognition
          </span>
        </div>
        <a
          href="/practice"
          className="rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
        >
          Start Practising
        </a>
        <p className="text-xs text-text-muted">
          Your camera stays in the browser. Only landmark coordinates are sent to the server.
        </p>
      </main>
    </div>
  );
}
