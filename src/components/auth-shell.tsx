import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { CoverCollage } from "@/components/cover-collage";

/** Sign-in screens: the form on the left, real covers on the right on desktop. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="page-shell grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-4 py-8 sm:px-10 lg:px-16 lg:py-10">
        <Link to="/" className="self-center text-4xl font-bold tracking-tight lg:self-start">vlnd</Link>
        <main className="page-form mx-auto flex w-full max-w-[400px] flex-1 flex-col py-10 lg:justify-center">{children}</main>
      </div>
      <div className="hidden items-center bg-tint px-[8%] lg:flex">
        <CoverCollage className="mx-auto max-w-[640px]" />
      </div>
    </div>
  );
}
