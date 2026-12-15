import "./globals.css";

export const metadata = {
  title: "Supino Reto — Simulador",
  description: "Simulador minimalista de supino reto controlado pela tecla F.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
