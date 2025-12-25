import ProposerReponse from "./components/ProposerReponse";

export default function App() {
  const texte =
    "Merci pour votre message. Nous revenons vers vous sous 24 heures avec plus d’informations.";

  const variantesPerso = [
    (t) => t,
    (t) => `Merci pour votre retour — nous reviendrons vers vous d'ici 24h. (${t})`,
    (t) => `Nous accusons réception et reviendrons vers vous sous 24h. ${t}`,
    (t) => `Message reçu. Comptez un retour sous 24 heures. ${t}`,
    (t) => `Nous vous recontactons dans les 24 heures. ${t}`,
  ];

  return (
    <div className="min-h-screen p-6">
      <ProposerReponse originalText={texte} variants={variantesPerso} />
    </div>
  );
}
