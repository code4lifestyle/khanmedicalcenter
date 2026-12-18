import Link from "next/link"

import { BrandMark, brandName } from "@/components/brand/logo"
import { ThemeToggle } from "@/components/theme-toggle"

export default function HomePage() {
  return (
    <main className="grid min-h-svh lg:grid-cols-[minmax(22rem,42%)_1fr]">
      <section className="order-2 flex flex-col bg-primary px-6 py-6 text-primary-foreground sm:px-10 sm:py-8 lg:order-1 lg:min-h-svh">
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandMark onPrimary className="size-11" />
            <div>
              <p>{brandName}</p>
              <p className="text-xs text-primary-foreground/70">Pharmacy desk</p>
            </div>
          </div>
          <ThemeToggle />
        </header>

        <div className="flex flex-1 flex-col justify-center py-12">
          <p className="text-sm text-primary-foreground/70">Before the counter opens</p>
          <h1 className="mt-3 max-w-md text-4xl tracking-wide sm:text-5xl">A quiet place for the medicines.</h1>
          <p className="mt-4 max-w-md text-base text-primary-foreground/80 sm:text-lg">
            Sign in to the desk. The portrait stays here, with the line that has guided the work for a thousand years.
          </p>
          <blockquote className="mt-8 max-w-md border-l border-primary-foreground/40 pl-4 text-base text-primary-foreground/90">
            Medicine is the science by which we learn the various states of the human body in health and when not in health, and the means by which health is likely to be lost and, when lost, is likely to be restored.
            <footer className="mt-3 text-sm text-primary-foreground/70">
              Ibn Sina (Avicenna)
              <span className="mt-1 block text-xs">The Canon of Medicine</span>
            </footer>
          </blockquote>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/login"
              className="inline-flex h-10 items-center rounded-full bg-primary-foreground px-5 text-sm text-primary"
            >
              Sign in
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex h-10 items-center rounded-full border border-primary-foreground/40 px-5 text-sm text-primary-foreground"
            >
              Open desk
            </Link>
          </div>
        </div>

        <footer className="pt-6 text-xs text-primary-foreground/70">
          © 2026 {brandName}. All rights reserved. @shahidkhan
        </footer>
      </section>

      <figure className="relative order-1 min-h-[48vh] lg:order-2 lg:min-h-svh">
        <img
          src="/avicenna-painting.jpg"
          alt="Oil painting of Ibn Sina, the historical pharmacist, beside jars and a mortar in an apothecary"
          className="absolute inset-0 size-full object-cover object-[center_18%]"
        />
        <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-6 py-6 text-sm text-white sm:px-8">
          Ibn Sina (Avicenna), pharmacist and physician
          <span className="mt-1 block text-xs text-white/75">About 980–1037</span>
        </figcaption>
      </figure>
    </main>
  )
}
