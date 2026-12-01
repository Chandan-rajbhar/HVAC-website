import { CHATBOT_KNOWLEDGE } from '../data/mockData';

const EXTENDED_INTENTS = [
  {
    triggers: ['hello', 'hi ', 'hey', 'good morning', 'good afternoon', 'good evening', 'greetings'],
    exactTriggers: ['hi', 'hey', 'hello', 'yo', 'sup'],
    response:
      "Hello! Welcome to No-Tech HVAC. I can answer questions about our 4-bay modular HVAC units, tonnage & compatibility, the $200 refundable reservation deposit, installation scheduling, or contractor certification. What would you like to know?",
  },
  {
    triggers: ['thank', 'thanks', 'appreciate', 'helpful', 'awesome', 'great'],
    response:
      "You're welcome! Let me know if you have any other questions about configuring your No-Tech system, scheduling an installation, or contractor onboarding.",
  },
  {
    triggers: ['tonnage', 'ton', 'upflow', 'downflow', 'horizontal', 'selection', 'configure', 'customiz', 'size', 'btu', 'finish', 'color', 'closet', 'attic', 'basement', 'garage'],
    response:
      "We offer No-Tech Modular HVAC Systems from 2.0 Ton to 5.0 Ton in Upflow, Downflow, and Horizontal configurations—suitable for closets, attics, basements, and garages. You can also customize your front-panel finish and individual bay colors in Step 1 of the Buyers Portal.",
    targetRoute: '/buyers',
    ctaText: 'Customize Your System',
  },
  {
    triggers: ['compatibility', 'voltage', '208', '230', 'single-phase', 'fuel', 'natural gas', 'line length', 'copper', '80 ft', 'clearance'],
    response:
      "In Step 2 (Check Compatibility) of the Buyers Portal, we verify your fuel source (Natural Gas, Electric, or Dual Fuel), 208/230V single-phase electrical supply, and copper line-set sizing (standard 3/4\" or 7/8\" under 80 ft, or upsized for runs over 80 ft) before checkout.",
    targetRoute: '/buyers',
    ctaText: 'Check Compatibility',
  },
  {
    triggers: ['install', 'swapping', 'swap', 'replace', 'maintenance', 'repair', '5 minute', 'five minute', 'quick disconnect', 'zero-loss'],
    response:
      "Each No-Tech unit separates the Blower, Heating Core, Evaporator Coil, and Filter/RFID Brain into 4 hot-swappable bays with zero-loss refrigerant quick-disconnects. Certified technicians can swap an individual module in under 5 minutes without opening the sealed refrigerant loop.",
    targetRoute: '/#interactive-demo',
    ctaText: 'View Interactive Demo',
  },
  {
    triggers: ['rfid', 'scan', 'continuity', 'diagnostic', 'fault', 'error', 'troubleshoot', 'warranty'],
    response:
      "Every modular bay carries an encrypted RFID tag logged by our Compliance Team. During servicing or commissioning, technicians run a continuity check and scan the replacement bay's RFID tag to validate system health and maintain full warranty compliance.",
    targetRoute: '/contractor/rfid',
    ctaText: 'Open RFID Diagnostics',
  },
  {
    triggers: ['modify', 'reschedule', 'change date', 'change time', 'cancel', 'my reservation', 'upcoming', 'queue'],
    response:
      "You can view your upcoming scheduled installations or modify your reservation date, 3-hour arrival window, service territory, and SMS/email alert preferences from My Reservations or directly from your Reservation Confirmation screen.",
    targetRoute: '/reservations',
    ctaText: 'View My Reservations',
  },
  {
    triggers: ['quiz', 'question', 'epa', 'coi', 'insurance', 'certif'],
    response:
      "Contractors apply through our Onboarding Portal by submitting their EPA Certification, State License, Business & Shipping Addresses, and Certificate of Insurance, followed by a 10-question technical certification quiz before final approval by our Authorization Team.",
    targetRoute: '/contractor',
    ctaText: 'Start Contractor Onboarding',
  },
];

export function getChatbotReply(rawQuery) {
  const query = (rawQuery || '').trim();
  const lower = query.toLowerCase();

  // 1. Check exact short greetings first
  const cleanWord = lower.replace(/[^a-z0-9\s]/g, '').trim();
  const exactMatch = EXTENDED_INTENTS.find(
    (intent) => intent.exactTriggers && intent.exactTriggers.includes(cleanWord)
  );
  if (exactMatch) {
    return {
      text: exactMatch.response,
      targetRoute: exactMatch.targetRoute,
      ctaText: exactMatch.ctaText,
    };
  }

  // 2. Check core CHATBOT_KNOWLEDGE entries
  const knowledgeMatch = CHATBOT_KNOWLEDGE.find((k) =>
    k.trigger.some((term) => lower.includes(term))
  );
  if (knowledgeMatch) {
    return {
      text: knowledgeMatch.response,
      targetRoute: knowledgeMatch.targetRoute,
      ctaText: knowledgeMatch.ctaText,
    };
  }

  // 3. Check extended conversational intents
  const extendedMatch = EXTENDED_INTENTS.find((intent) =>
    intent.triggers.some((term) => lower.includes(term))
  );
  if (extendedMatch) {
    return {
      text: extendedMatch.response,
      targetRoute: extendedMatch.targetRoute,
      ctaText: extendedMatch.ctaText,
    };
  }

  // 4. Conversational fallback that acknowledges the user's typed input
  return {
    text: `Thanks for asking about "${query}". While I specialize in No-Tech HVAC modular units, tonnage & compatibility checks, $200 reservation deposits, installation time slots, and contractor certification, you can ask me specific questions on any of those topics—or pick a quick topic below to jump right in.`,
    options: [
      'System Selection & Tonnage',
      'Installation & Swapping Guide',
      'Reservation & $200 Deposit',
      'Contractor Onboarding & Quiz',
    ],
  };
}
