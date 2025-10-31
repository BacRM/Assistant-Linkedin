import { useMemo, useRef, useState } from "react";

const DEFAULT_TEXT =
  "Merci pour votre message. Nous revenons vers vous sous 24 heures avec plus d’informations.";

const BASE_VARIANTS = [
  (t) => t,
  (t) => `Autrement dit : ${t}`,
  (t) => `En d'autres termes, ${t}`,
  (t) => `Voici une reformulation : ${t}`,
  (t) => `Pour résumer : ${t}`,
  (t) => `Une autre manière de le formuler : ${t}`,
  (t) => `On peut aussi dire : ${t}`,
  (t) => `Formulé différemment : ${t}`,
  (t) => `Version alternative — ${t}`,
  (t) => `Suggestion de réponse : ${t}`,
];

function shuffle(array) {
  const a = array.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function ProposerReponse({
  originalText = DEFAULT_TEXT,
  variants = BASE_VARIANTS,
  title = "Propositions de formulation",
}) {
  const [history, setHistory] = useState([]);
  const orderRef = useRef(shuffle([...Array(variants.length).keys()]));
  const [currentIndex, setCurrentIndex] = useState(orderRef.current[0] ?? 0);

  const currentText = useMemo(() => {
    const fn = variants[currentIndex] || ((t) => t);
    return fn(originalText);
  }, [currentIndex, originalText, variants]);

  const proposeNext = () => {
    const used = new Set(history.concat(currentIndex));
    if (used.size >= variants.length) {
      orderRef.current = shuffle([...Array(variants.length).keys()]);
      setHistory([]);
      setCurrentIndex(orderRef.current[0]);
      return;
    }
    const nextIndex = orderRef.current.find((i) => !used.has(i)) ?? 0;
    setHistory((h) => h.concat(currentIndex));
    setCurrentIndex(nextIndex);
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(currentText);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = currentText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-4">
      <h2 className="text-xl font-semibold">{title}</h2>

      <div className="rounded-2xl shadow p-4 border">
        <div className="text-sm text-gray-500 mb-2">Texte source</div>
        <p className="text-base">{originalText}</p>
      </div>

      <div className="rounded-2xl shadow p-4 border bg-gray-50">
        <div className="text-sm text-gray-500 mb-2">Reformulation</div>
        <p className="text-base whitespace-pre-wrap">{currentText}</p>
      </div>

      <div className="flex gap-2">
        <button
          onClick={proposeNext}
          className="px-4 py-2 rounded-2xl shadow border hover:opacity-90"
        >
          Proposez une réponse
        </button>
        <button
          onClick={copyToClipboard}
          className="px-4 py-2 rounded-2xl shadow border hover:opacity-90"
        >
          Copier
        </button>
      </div>

      <div className="text-xs text-gray-500">
        Variantes utilisées : {history.length + 1}/{variants.length}
      </div>
    </div>
  );
}
