"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import Logo from "@/components/ui/Logo";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);

  return (
    <div className="flex min-h-screen flex-col px-5 py-6">
      <header className="mx-auto w-full max-w-5xl"><Logo /></header>
      <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center py-12 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-[#FCEDED] text-danger"><AlertTriangle size={30} /></span>
        <h1 className="mt-6 font-heading text-3xl font-extrabold">Un problème est survenu</h1>
        <p className="mt-3 leading-relaxed text-ink-2">La page n'a pas pu se charger. Vérifiez votre connexion internet puis réessayez.</p>
        {error.digest && <p className="num mt-2 text-xs text-ink-2">Code : {error.digest}</p>}
        <div className="mt-8 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
          <button onClick={reset} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-btn bg-primary px-6 font-semibold text-white hover:bg-primary-hover"><RotateCcw size={17} /> Réessayer</button>
          <Link href="/" className="inline-flex min-h-12 items-center justify-center rounded-btn border border-line bg-white px-6 font-semibold hover:bg-page">Retour à l'accueil</Link>
        </div>
      </main>
    </div>
  );
}
