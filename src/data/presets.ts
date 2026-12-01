import type { ScheduleDraft, SupplementCategory } from '../types/supplement';

export interface SupplementPreset {
  preset_id: string;
  name: string;
  category: SupplementCategory;
  dosage_amount: number;
  dosage_unit: string;
  function_summary: string;
  side_effects: string;
  interactions: string | null;
  intake_notes: string | null;
  schedules: ScheduleDraft[];
}

export const PRESETS: readonly SupplementPreset[] = [
  {
    preset_id: 'creatine-monohydrate',
    name: 'Kreatin-Monohydrat',
    category: 'performance',
    dosage_amount: 5,
    dosage_unit: 'g',
    function_summary:
      'Füllt die Phosphokreatin-Speicher der Muskulatur auf und steigert so die Leistung bei kurzen, intensiven Belastungen wie Krafttraining oder Sprints. Unterstützt bei regelmäßigem Training Kraft- und Muskelzuwachs. Eines der am besten untersuchten Sportsupplements.',
    side_effects:
      'Häufig leichte Gewichtszunahme (1–2 kg) durch Wassereinlagerung im Muskel. Bei großen Einzeldosen Magen-Darm-Beschwerden möglich. Kann den Kreatinin-Wert im Blut erhöhen, ohne dass eine Nierenschädigung vorliegt – vor Laboruntersuchungen erwähnen. Bei bestehender Nierenerkrankung nur nach ärztlicher Rücksprache.',
    interactions:
      'Bei Medikamenten, die die Niere belasten (z. B. regelmäßige hochdosierte Schmerzmittel wie NSAR), ärztlich abklären. Lässt sich gut mit Whey oder Kohlenhydraten kombinieren.',
    intake_notes:
      'Täglich, auch an trainingsfreien Tagen – der Zeitpunkt ist zweitrangig. Mit ausreichend Flüssigkeit einnehmen. Eine Ladephase ist nicht nötig.',
    schedules: [{ time_slot: 'morning', dose_multiplier: 1, training_day_only: false }],
  },
  {
    preset_id: 'vitamin-d3-k2',
    name: 'Vitamin D3 + K2',
    category: 'health',
    dosage_amount: 1,
    dosage_unit: 'Kapseln',
    function_summary:
      'Vitamin D trägt zum Erhalt normaler Knochen, Muskelfunktion und Immunfunktion bei; besonders relevant in den Wintermonaten mit wenig Sonnenlicht. Vitamin K2 unterstützt die normale Blutgerinnung und den Knochenstoffwechsel. Übliche Dosis: 1000–2000 IE D3 mit 100–200 µg K2.',
    side_effects:
      'Bei dauerhafter Überdosierung Hyperkalzämie möglich (Übelkeit, Müdigkeit, Nierensteine). Ohne ärztliche Begleitung nicht mehr als 4000 IE pro Tag. Den Vitamin-D-Spiegel (25-OH-D) idealerweise im Blut bestimmen lassen.',
    interactions:
      'Vitamin K2 kann die Wirkung von Gerinnungshemmern vom Cumarin-Typ (z. B. Phenprocoumon/Marcumar, Warfarin) abschwächen – in diesem Fall nur nach ärztlicher Rücksprache. Thiazid-Diuretika können zusammen mit Vitamin D den Calciumspiegel erhöhen.',
    intake_notes: 'Zu einer fetthaltigen Mahlzeit einnehmen, da beide Vitamine fettlöslich sind.',
    schedules: [{ time_slot: 'morning', dose_multiplier: 1, training_day_only: false }],
  },
  {
    preset_id: 'magnesium-bisglycinate',
    name: 'Magnesiumbisglycinat',
    category: 'recovery',
    dosage_amount: 2,
    dosage_unit: 'Kapseln',
    function_summary:
      'Magnesium trägt zu normaler Muskelfunktion, Energiestoffwechsel und Nervenfunktion bei und kann die Verringerung von Müdigkeit unterstützen. Die Bisglycinat-Form ist gut bioverfügbar und magenschonend. Üblich sind 100–300 mg elementares Magnesium pro Tag – Herstellerangabe pro Kapsel prüfen.',
    side_effects:
      'In höheren Dosen weicher Stuhl oder Durchfall möglich (bei Bisglycinat seltener als bei Citrat oder Oxid). Aus Supplementen nicht mehr als 250 mg pro Tag ohne Rücksprache. Bei eingeschränkter Nierenfunktion nur nach ärztlicher Rücksprache.',
    interactions:
      'Mindestens 2–4 Stunden Abstand zu bestimmten Antibiotika (Tetrazykline, Chinolone), Bisphosphonaten und Schilddrüsenhormonen (L-Thyroxin), da Magnesium deren Aufnahme vermindert. Hochdosiertes Zink und Calcium nicht zeitgleich einnehmen.',
    intake_notes: 'Abends einnehmen, unterstützt bei vielen das Abschalten vor dem Schlafen.',
    schedules: [{ time_slot: 'evening', dose_multiplier: 1, training_day_only: false }],
  },
  {
    preset_id: 'whey-isolate',
    name: 'Whey / Clear Whey Isolat',
    category: 'recovery',
    dosage_amount: 1,
    dosage_unit: 'Scoop',
    function_summary:
      'Schnell verfügbares, vollständiges Molkenprotein mit allen essenziellen Aminosäuren und viel Leucin. Hilft, den täglichen Proteinbedarf (rund 1,6–2,2 g pro kg Körpergewicht bei Krafttraining) zu decken und unterstützt den Muskelaufbau. Ein Scoop liefert meist 20–27 g Protein.',
    side_effects:
      'Bei Laktoseintoleranz Blähungen oder Bauchschmerzen möglich – Isolat ist meist laktosearm. Bei Milcheiweißallergie meiden. Vereinzelt wird ein Zusammenhang mit Hautunreinheiten berichtet.',
    interactions: 'Keine relevanten Wechselwirkungen bekannt. Die gesamte Proteinzufuhr aus der Ernährung mitberücksichtigen.',
    intake_notes: 'Mit 250–300 ml Wasser oder Milch shaken. Clear Whey mit kaltem Wasser anrühren. Zeitpunkt flexibel, gut nach dem Training.',
    schedules: [{ time_slot: 'post_workout', dose_multiplier: 1, training_day_only: true }],
  },
  {
    preset_id: 'omega-3',
    name: 'Omega-3 (EPA/DHA)',
    category: 'health',
    dosage_amount: 2,
    dosage_unit: 'Kapseln',
    function_summary:
      'Die Fettsäuren EPA und DHA tragen ab 250 mg pro Tag zu einer normalen Herzfunktion bei; DHA unterstützt zudem Gehirnfunktion und Sehkraft. Sinnvoll, wenn selten fetter Seefisch gegessen wird. Üblich sind 250–1000 mg EPA+DHA pro Tag.',
    side_effects:
      'Fischiges Aufstoßen und Magen-Darm-Beschwerden möglich. Bei dauerhaft hohen Dosen (ab etwa 1 g pro Tag) leicht erhöhtes Risiko für Vorhofflimmern, besonders bei Vorerkrankungen des Herzens. Hohe Dosen können die Blutungsneigung erhöhen.',
    interactions:
      'Kann die Wirkung von Gerinnungshemmern und Thrombozytenaggregationshemmern (z. B. ASS, Clopidogrel) verstärken. Leicht blutdrucksenkende Wirkung kann sich mit Blutdruckmedikamenten addieren.',
    intake_notes: 'Zu einer fetthaltigen Mahlzeit einnehmen, das verbessert die Aufnahme und reduziert Aufstoßen.',
    schedules: [{ time_slot: 'morning', dose_multiplier: 1, training_day_only: false }],
  },
  {
    preset_id: 'caffeine',
    name: 'Koffein',
    category: 'focus',
    dosage_amount: 1,
    dosage_unit: 'Kapseln',
    function_summary:
      'Steigert Wachheit, Konzentration und kann die Leistungsfähigkeit im Training erhöhen sowie das Belastungsempfinden senken. Wirksam sind etwa 3 mg pro kg Körpergewicht; eine Kapsel enthält meist 100–200 mg.',
    side_effects:
      'Unruhe, Herzklopfen, Nervosität, Magenbeschwerden und Schlafstörungen möglich; bei regelmäßiger Einnahme Gewöhnung. Für gesunde Erwachsene gelten bis 400 mg pro Tag und 200 mg als Einzeldosis als unbedenklich, in Schwangerschaft und Stillzeit höchstens 200 mg pro Tag. Bei Herzrhythmusstörungen oder Bluthochdruck ärztlich abklären.',
    interactions:
      'Kaffee, Energydrinks und Pre-Workout-Booster addieren sich. Einige Medikamente verlangsamen den Koffeinabbau deutlich (z. B. Fluvoxamin, Ciprofloxacin, hormonelle Verhütungsmittel). Verstärkt die Wirkung anderer Stimulanzien.',
    intake_notes: 'Etwa 30–60 Minuten vor dem Training. Mindestens 6 Stunden Abstand zum Schlafengehen halten.',
    schedules: [{ time_slot: 'pre_workout', dose_multiplier: 1, training_day_only: true }],
  },
  {
    preset_id: 'zinc',
    name: 'Zink',
    category: 'health',
    dosage_amount: 1,
    dosage_unit: 'Tabletten',
    function_summary:
      'Zink trägt zu einer normalen Funktion des Immunsystems, zum Erhalt normaler Haut, Haare und Nägel sowie zu einem normalen Testosteronspiegel bei. Bei starkem Schwitzen und pflanzenbetonter Ernährung kann der Bedarf erhöht sein. Üblich sind 5–15 mg pro Tag.',
    side_effects:
      'Auf nüchternen Magen häufig Übelkeit. Dauerhaft mehr als 25 mg pro Tag kann einen Kupfermangel verursachen und das Immunsystem beeinträchtigen.',
    interactions:
      'Mindestens 2 Stunden Abstand zu Antibiotika (Tetrazykline, Chinolone) und Bisphosphonaten. Hochdosiertes Eisen, Calcium und Magnesium vermindern die Zinkaufnahme und umgekehrt. Hemmt die Aufnahme von Kupfer.',
    intake_notes: 'Mit einer kleinen Mahlzeit einnehmen, falls der Magen empfindlich ist. Nicht zeitgleich mit Magnesium.',
    schedules: [{ time_slot: 'morning', dose_multiplier: 1, training_day_only: false }],
  },
  {
    preset_id: 'electrolytes',
    name: 'Elektrolyte',
    category: 'performance',
    dosage_amount: 1,
    dosage_unit: 'Scoop',
    function_summary:
      'Ersetzt Natrium, Kalium und Magnesium, die beim Schwitzen verloren gehen. Unterstützt die Flüssigkeitsaufnahme und Leistungsfähigkeit bei langen, intensiven oder heißen Trainingseinheiten.',
    side_effects:
      'Bei zu hoher Konzentration Magen-Darm-Beschwerden. Bei Bluthochdruck die zusätzliche Natriumzufuhr beachten. Bei Nierenerkrankungen nur nach ärztlicher Rücksprache, da Kalium und Natrium relevant sind.',
    interactions:
      'Kaliumsparende Diuretika, ACE-Hemmer und Sartane können zusammen mit kaliumhaltigen Elektrolyten den Kaliumspiegel erhöhen. Bei Blutdruckmedikation ärztlich abklären.',
    intake_notes: 'In 500–750 ml Wasser auflösen und vor sowie während des Trainings trinken. Für kurze, lockere Einheiten meist nicht nötig.',
    schedules: [{ time_slot: 'pre_workout', dose_multiplier: 1, training_day_only: true }],
  },
];
