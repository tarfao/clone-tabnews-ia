"use client";

import { useEffect, useRef, useState } from "react";
import { iniciarSupino } from "./supino";

export default function Home() {
  const canvasRef = useRef(null);
  const [reps, setReps] = useState(0);

  useEffect(() => iniciarSupino(canvasRef.current, setReps), []);

  return (
    <main>
      <header>
        <h1>Supino reto</h1>
        <p className="reps">
          Repetições:{" "}
          <span key={reps} id="reps" className={reps ? "pulse" : undefined}>
            {reps}
          </span>
        </p>
      </header>

      <canvas
        ref={canvasRef}
        width={800}
        height={460}
        aria-label="Pessoa deitada no supino reto"
      />

      <p className="dica">
        Aperte <kbd>F</kbd> várias vezes para empurrar a barra. Se parar, o
        peso desce. <kbd>R</kbd> zera a contagem.
      </p>
    </main>
  );
}
