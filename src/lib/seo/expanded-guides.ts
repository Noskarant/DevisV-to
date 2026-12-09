import type { SeoGuide } from "./guides";
import { documentTopics } from "./document-topics";
import { careTopics } from "./care-topics";

type Topic = (typeof documentTopics)[number];

const topics: Topic[] = [...documentTopics, ...careTopics];
const date = "2026-12-09";

const categoryNotes: Record<string, { heading: string; paragraphs: string[]; bullets: string[] }> = {
  "Devis et accord": {
    heading: "Conserver une trace de l’accord",
    paragraphs: ["En France, le vétérinaire doit pouvoir expliquer ses honoraires. Le montant annoncé, son mode de calcul et les prestations effectivement comprises sont des éléments différents. Un devis détaillé est particulièrement utile lorsque le soin comporte plusieurs étapes.", "Conservez la version datée, les annexes et les échanges. Si le document évolue, demandez une explication écrite des changements. Une question financière ne doit pas retarder une prise en charge urgente."],
    bullets: ["Date et version du document.", "Total annoncé et hypothèses associées.", "Information prévue en cas de modification."]
  },
  "Montants et facturation": {
    heading: "Reconstituer le montant sans compter deux fois une ligne",
    paragraphs: ["Sur un document détaillé, distinguez les prestations, le prix unitaire, la quantité, les sous-totaux et les paiements. Par exemple, deux unités à 20 € donnent 40 € avant une éventuelle taxe ou remise ; ce chiffre illustre un calcul et non un tarif vétérinaire.", "Lorsque le document mélange forfaits et postes détaillés, demandez si les détails constituent une ventilation du forfait ou des frais réellement supplémentaires."],
    bullets: ["Unité et quantité réellement facturées.", "Montants HT, taxes et TTC.", "Acomptes ou règlements à rapprocher du solde."]
  },
  "Assurance et règlement": {
    heading: "Distinguer le prix du soin et son financement",
    paragraphs: ["Le document de la clinique indique le prix des prestations. Un contrat d’assurance ou un échéancier décrit d’autres conditions. Ne déduisez pas un remboursement du seul devis, même si un pourcentage figure dans votre contrat.", "Pour vérifier un remboursement, gardez la facture, la décision de l’assureur et les preuves de paiement. La clinique et l’assureur peuvent chacun clarifier les montants dont ils sont responsables."],
    bullets: ["Référence du document et date.", "Montants couverts ou payés confirmés.", "Somme restant réellement à votre charge."]
  },
  "Consultations et prévention": {
    heading: "Distinguer le rendez-vous des actes associés",
    paragraphs: ["Un rendez-vous peut être présenté comme un tarif de consultation auquel s’ajoutent, selon la proposition, des examens, produits ou démarches. Un forfait peut au contraire regrouper certains de ces postes.", "Demandez quelles prestations sont prévues pour ce rendez-vous et lesquelles feront éventuellement l’objet d’un document distinct. Ne déduisez pas un protocole médical à partir des seuls montants."],
    bullets: ["Type et date du rendez-vous.", "Actes, produits ou documents inclus.", "Prestations à venir et suivi annoncé."]
  },
  "Analyses et laboratoire": {
    heading: "Suivre le parcours de l’échantillon",
    paragraphs: ["Le prélèvement, sa préparation, les mesures effectuées, un éventuel envoi et le compte rendu représentent des étapes différentes. Le devis peut les regrouper ou les détailler.", "Identifiez les analyses nommées dans le document et les éventuels frais de laboratoire externe. Le résultat et son interprétation clinique restent du ressort du vétérinaire."],
    bullets: ["Échantillon et nombre de prélèvements.", "Panel exact ou analyse individuelle.", "Transport, laboratoire et restitution des résultats."]
  },
  "Imagerie et examens techniques": {
    heading: "Séparer réalisation de l’examen et compte rendu",
    paragraphs: ["Un devis d’imagerie peut distinguer la préparation, la réalisation des images ou des mesures et leur interprétation. L’unité de facturation peut dépendre de la région examinée, de la séance ou du nombre de clichés.", "Si un examen complémentaire est prévu, vérifiez s’il appartient à l’estimation de départ ou constitue une option. Demandez au vétérinaire d’expliquer les résultats plutôt que de les interpréter à partir des libellés."],
    bullets: ["Région ou périmètre de l’examen.", "Préparation et matériel éventuels.", "Interprétation et examens de contrôle."]
  },
  "Interventions chirurgicales": {
    heading: "Lire le parcours avant, pendant et après l’intervention",
    paragraphs: ["Le nom de l’acte principal ne décrit pas nécessairement l’ensemble des prestations. Un devis peut aussi inclure des examens préalables, l’anesthésie, du matériel, une surveillance et des soins de suivi.", "Repérez les prestations conditionnelles et la manière dont la clinique vous informera si la situation change. Demandez au vétérinaire de vous expliquer les options médicales ; le document financier ne permet pas de trancher entre elles."],
    bullets: ["Acte principal et matériel spécifique.", "Examens et surveillance compris.", "Contrôles prévus et frais éventuellement distincts."]
  },
  "Anesthésie et surveillance": {
    heading: "Comprendre la chronologie de la prise en charge",
    paragraphs: ["Un document peut répartir les postes entre la préparation, l’anesthésie, sa surveillance et le réveil. Certains éléments sont inclus dans un forfait tandis que d’autres sont détaillés à part.", "Vérifiez les unités et durées figurant sur le document. Le choix du protocole et son adaptation à l’animal sont des décisions du vétérinaire ; ne les déduisez pas des prix."],
    bullets: ["Préparation et examens préalables.", "Geste, produits, durée et surveillance.", "Réveil et suivi après l’acte."]
  },
  "Dentisterie et soins de la bouche": {
    heading: "Repérer les prestations certaines et conditionnelles",
    paragraphs: ["Un devis dentaire peut comprendre un bilan, de l’imagerie, des soins et une phase de surveillance. Le nombre de dents concernées et la nature précise des gestes peuvent modifier le périmètre annoncé.", "Faites préciser le scénario chiffré et la façon dont les gestes supplémentaires seront discutés. Ne déduisez pas du prix le besoin d’effectuer ou non une extraction."],
    bullets: ["Bilan et imagerie déjà compris.", "Nombre ou catégorie d’actes estimés.", "Modalités de suivi après le rendez-vous."]
  },
  "Hospitalisation, suivi et autres soins": {
    heading: "Rapprocher le séjour ou le suivi de sa facturation",
    paragraphs: ["Les documents de suivi peuvent présenter des périodes de prise en charge, des actes effectués et des produits remis. Un même document peut comporter un montant déjà connu et des postes qui évolueront selon la durée ou les prestations réalisées.", "Conservez les factures datées et demandez ce qui est couvert par le forfait. Si l’état de l’animal vous inquiète, contactez directement la clinique : l’explication d’une facture ne remplace jamais une consultation."],
    bullets: ["Durée, nombre de séances ou unité du forfait.", "Actes et produits inclus.", "Conditions de suivi et éventuels frais complémentaires."]
  }
};

const remunerationSource = {
  label: "Ordre national des vétérinaires — Code de déontologie, rémunération (R242-49)",
  href: "https://www.veterinaire.fr/la-profession-veterinaire/la-reglementation-professionnelle/code-de-deontologie/exercice-exercice-de-la-medecine-r242-43-77"
};

export const expandedGuides: SeoGuide[] = topics.map((topic) => {
  const notes = categoryNotes[topic.category];
  const peers = topics.filter((peer) => peer.category === topic.category);
  const position = peers.findIndex((peer) => peer.slug === topic.slug);
  const relatedSlugs = [
    topic.parent,
    ...[1, 2, -1].map((offset) => peers[(position + offset + peers.length) % peers.length].slug),
    "comprendre-devis-veterinaire"
  ].filter((slug, index, list) => slug !== topic.slug && list.indexOf(slug) === index);

  return {
    slug: topic.slug,
    title: topic.title,
    metaTitle: topic.title,
    description: topic.meaning + " " + topic.check,
    eyebrow: topic.category,
    intro: topic.meaning,
    takeaway: [topic.check, topic.question, "Demandez le détail du périmètre chiffré plutôt qu’une comparaison de prix sans contexte."],
    sections: [
      {
        title: "Ce qu’il faut vérifier sur votre document",
        paragraphs: [topic.check],
        callout: { title: "Question à poser à la clinique", body: topic.question }
      },
      {
        title: notes.heading,
        paragraphs: notes.paragraphs,
        bullets: notes.bullets
      },
      {
        title: "Préparer une demande d’explication",
        paragraphs: ["Relevez le libellé exact, la quantité et le montant concernés. Vous pouvez les joindre à votre question pour que la clinique identifie précisément la prestation.", "Si vous avez reçu un devis et une facture, gardez-les ensemble. DevisVéto peut vous aider à lire leurs lignes et à préparer un échange ; le service ne rend pas d’avis médical ni de jugement sur les honoraires."]
      }
    ],
    faqs: [
      { question: topic.question, answer: topic.check + " La clinique peut confirmer le contenu exact de sa propre proposition." },
      { question: "Le libellé suffit-il à connaître le montant final ?", answer: "Non. L’unité facturée, le périmètre du forfait et les éventuels postes conditionnels doivent être rapprochés du total annoncé." }
    ],
    relatedSlugs,
    ...(topic.category === "Devis et accord" ? { sources: [remunerationSource] } : {}),
    publishedAt: date,
    updatedAt: date
  };
});

export const expandedGuideCategories = Array.from(new Set(topics.map((topic) => topic.category)));
