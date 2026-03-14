export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0F0F0F]">
      <main className="flex flex-col items-center gap-8 text-center">
        <h1 className="text-5xl font-bold tracking-tight text-[#F5F5F5]">
          ASL Translator
        </h1>
        <p className="max-w-md text-lg text-[#A0A0A0]">
          Real-time American Sign Language to text and speech.
          Powered by MediaPipe and machine learning.
        </p>
        <div className="flex gap-4">
          <span className="rounded-full bg-[#4F9CF7]/20 px-4 py-2 text-sm font-medium text-[#4F9CF7]">
            Fingerspelling
          </span>
          <span className="rounded-full bg-[#A78BFA]/20 px-4 py-2 text-sm font-medium text-[#A78BFA]">
            Word Recognition
          </span>
        </div>
        <p className="text-sm text-[#666666]">
          Camera + landmarks stay in your browser. Only coordinates are sent to the server.
        </p>
      </main>
    </div>
  );
}
