"use client";
import dynamic from "next/dynamic";

// The builder uses WebGL, canvas and localStorage, so it only renders in the browser.
const Builder = dynamic(() => import("../components/Builder"), { ssr: false });

export default function Page() {
  return <Builder />;
}
