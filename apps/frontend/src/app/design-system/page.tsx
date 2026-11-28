import { Plus_Jakarta_Sans, Anuphan } from "next/font/google";
import { DesignSystemShowcase } from "../../components/ds/DesignSystemShowcase";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const anuphan = Anuphan({
  subsets: ["thai", "latin"],
  variable: "--font-anuphan",
  display: "swap",
});

export default function DesignSystemPage() {
  return (
    <div className={`${plusJakarta.variable} ${anuphan.variable} font-sans`}>
      <DesignSystemShowcase />
    </div>
  );
}
