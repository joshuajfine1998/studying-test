import { Inter, Heebo } from "next/font/google";
import "./globals.css";

// Inter for the interface (Nike's Helvetica Now is licensed to Nike). Inter has no Hebrew letters,
// so Hebrew text falls back to Heebo, the font the original site already used.
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-inter", display: "swap" });
const heebo = Heebo({ subsets: ["hebrew"], weight: ["400", "500", "600"], variable: "--font-heebo", display: "swap" });

export const metadata = {
  title: "Fleitman Mouthguard · עיצוב מגן שיניים",
  description: "עצבו מגן שיניים אישי של Fleitman בתלת־ממד: צבעים, דוגמאות, שם, מספר ולוגו, ושלחו הזמנה בוואטסאפ.",
  icons: { icon: "/favicon-dark.png" },
  openGraph: {
    type: "website",
    locale: "he_IL",
    siteName: "Fleitman Mouthguard",
    title: "Fleitman Mouthguard · עצבו את המגן שלכם",
    description: "מגן שיניים בעיצוב אישי: צבעים, דוגמאות, שם, מספר ולוגו. רואים כל שינוי בתלת־ממד ומזמינים בוואטסאפ.",
  },
};

export const viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default function RootLayout({ children }) {
  return (
    <html lang="he" dir="rtl" className={`${inter.variable} ${heebo.variable}`}>
      <body>{children}</body>
    </html>
  );
}
