import type { ServiceCatalogItem, SiteSettings } from '../types/models';

export const BUSINESS_INFO = {
  brand: 'THEOS PC',
  legalName: 'THEOS PC Enterprises',
  founder: 'Sujith Kumar',
  coFounder: 'Guna',
  coFounderNote: 'Co-founder & Lead Technician (editable profile)',
  foundedDate: '3 August 2025',
  location: 'Chennai, Tamil Nadu, India',
  email: 'theospcenterprises@gmail.com',
  whatsappPrimary: '+91 88380 22016',
  whatsappPrimaryRaw: '918838022016',
  whatsappSecondary: '+91 82485 71022',
  whatsappSecondaryRaw: '918248571022',
  previousDomain: 'theospc.shop',
  msmeNote: 'MSME / Udyam Registered · Not GST Registered (no GST added to prices)',
};

export const FOUNDER_NOTE =
  'Computers have been a part of my life for as long as I can remember. I have always wanted to build something of my own—something that helps people access reliable technology without paying unreasonable prices. THEOS PC is my way of turning that lifelong passion into something meaningful. We’re growing, learning, and building trust one honest transaction at a time.';

export const BUSINESS_MILESTONES = {
  pcBuilds: '75+',
  componentsSold: '115+',
  servicesCompleted: '80+',
  activeMembers: '200+',
};

export const FEATURED_TOURNAMENT = {
  title: 'THEOS FRAGFEST',
  subtitle: 'Valorant Duo Tournament',
  tagline: 'Play · Compete · Win',
  dateLabel: '30 December 2026',
  dateNote: 'Tentative date — may be rescheduled depending on participant registrations.',
  format: '2v2',
  entryFee: 'Free Entry',
  slots: '64 Team Slots',
  platform: 'PC Only',
  prize: '2 × Wallpaper Engine Steam Gifts (Winning Duo)',
  detailsNote: 'Maps & match details will be announced soon.',
  posterUrl: '/assets/aistudio/image_5d451b23.png',
  registerUrl: 'https://challonge.com/6us1yeyb',
};

export const INITIAL_ADMIN_EMAILS = [
  'mrxsujithop@gmail.com',
];

export const INITIAL_MODERATOR_EMAILS = [
  'gunamad2004@gmail.com',
];

export const HARDWARE_CATEGORIES: string[] = [
  'Graphics Cards (GPU)',
  'Processors (CPU)',
  'Motherboards',
  'RAM',
  'SSD / HDD',
  'Power Supplies',
  'Cabinets',
  'Cooling Systems',
  'Monitors',
  'Laptops',
  'Gaming Consoles',
  'Controllers',
  'Peripherals',
  'Accessories',
  'Other Components',
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  whatsappPrimary: '+918838022016',
  whatsappSecondary: '+918248571022',
  email: 'theospcenterprises@gmail.com',
  location: 'Chennai, Tamil Nadu, India',
  whatsappCommunityUrl: 'https://chat.whatsapp.com/KotLrIWcmfD6EwB2L6FbtB',
  whatsappCommunityCount: '200+ members',
  redditUrl: 'https://www.reddit.com/r/Theos_PC/',
  instagramUrl: '',
  weekendServiceNote:
    'Services are operated primarily on weekends (Saturday & Sunday). Immediate weekday pickup or on-site service is not guaranteed.',
  bookingSlotsNote:
    'Weekend service slots open each week. Submit a request anytime and we will confirm slot availability over WhatsApp.',
  acceptingBookings: true,
  availabilityDisclaimer:
    'Availability is subject to confirmation. Product listings and prices may change. Please contact THEOS PC before making payment.',
};

export const DEFAULT_SERVICE_CATALOG: Omit<ServiceCatalogItem, 'id'>[] = [
  {
    group: 'PC',
    section: 'PC Maintenance & Diagnostics',
    name: 'Full PC Cleaning',
    description:
      'Complete internal and external cleaning including dust removal from fans, heatsinks, filters, and cabinet interiors.',
    onSitePrice: '₹999 + ₹299 Chennai visit',
    offSitePrice: '₹750',
    materialsNote:
      'Chennai core visit fee is ₹299 flat (outer areas ₹399–₹499 quoted upfront). Off-site customers cover shipping / delivery both ways.',
    turnaround: 'Weekend slot (same day to 2 days)',
    sortOrder: 1,
    active: true,
  },
  {
    group: 'PC',
    section: 'PC Maintenance & Diagnostics',
    name: 'PC Inspection & Troubleshooting',
    description:
      'Component-level diagnostic inspection and troubleshooting with repair or replacement recommendations after testing.',
    onSitePrice: '₹699 all-in (Chennai visit included)',
    offSitePrice: '₹499',
    materialsNote:
      'On-site rate covers Chennai core travel + full PC diagnosis (outer areas quoted upfront). Diagnosis fee is confirmed before service starts.',
    turnaround: 'Weekend slot / typically 2–3 days off-site',
    sortOrder: 2,
    active: true,
  },
  {
    group: 'PC',
    section: 'GPU & Motherboard Services',
    name: 'GPU Thermal Service',
    description:
      'Thermal pad and thermal paste replacement to address elevated temperatures and thermal throttling.',
    onSitePrice: 'Off-site only (bench testing required)',
    offSitePrice: '₹899',
    materialsNote:
      'Thermal pads + thermal paste materials reference: ₹4,000. Material costs are additional where applicable. Off-site shipping borne by customer.',
    turnaround: 'Weekend slot / 2–3 days off-site',
    sortOrder: 3,
    active: true,
  },
  {
    group: 'PC',
    section: 'GPU & Motherboard Services',
    name: 'BIOS Bricked Motherboard Service',
    description: 'Recovery and reprogramming service for bricked or corrupted motherboard BIOS chips.',
    onSitePrice: 'Off-site recommended',
    offSitePrice: '₹2,999',
    materialsNote: 'Final feasibility confirmed after inspection.',
    turnaround: '2–5 days after receipt',
    sortOrder: 4,
    active: true,
  },
  {
    group: 'PC',
    section: 'GPU & Motherboard Services',
    name: 'GPU Repair & Inspection',
    description:
      'Bench-level diagnostics and repair assessment for display artefacts, no-display, power rail, or fan/connector faults.',
    onSitePrice: 'Not available (Off-site bench only)',
    offSitePrice: 'Quote after inspection',
    materialsNote:
      'Complex GPU faults require our dedicated test bench and carry uncertain outcomes; not every fault is repairable. Diagnosis fee applies if approved beforehand.',
    turnaround: 'Based on fault & parts availability',
    sortOrder: 5,
    active: true,
  },
  {
    group: 'CONSOLE',
    section: 'Controller Repairs',
    name: 'Stick Drift Repair',
    description: 'Analog stick cleaning, calibration, or module replacement for controller drift.',
    onSitePrice: 'Off-site only',
    offSitePrice: '₹500',
    materialsNote: 'Per controller, confirmed after inspection.',
    turnaround: '1–3 days',
    sortOrder: 10,
    active: true,
  },
  {
    group: 'CONSOLE',
    section: 'Controller Repairs',
    name: 'Button Issue Repair',
    description: 'Repair for unresponsive, sticky, or double-registering controller buttons.',
    onSitePrice: 'Off-site only',
    offSitePrice: '₹200',
    turnaround: '1–2 days',
    sortOrder: 11,
    active: true,
  },
  {
    group: 'CONSOLE',
    section: 'Controller Repairs',
    name: 'Vibration Motor Fix',
    description: 'Troubleshooting and repair for controller haptic/rumble motors.',
    onSitePrice: 'Off-site only',
    offSitePrice: '₹50',
    turnaround: '1–2 days',
    sortOrder: 12,
    active: true,
  },
  {
    group: 'CONSOLE',
    section: 'Controller Repairs',
    name: 'Battery Boosting (PS4 / PS5)',
    description: 'Battery check, terminal maintenance, and charging optimization for DualShock 4 / DualSense controllers.',
    onSitePrice: 'Off-site only',
    offSitePrice: '₹200',
    turnaround: '1–2 days',
    sortOrder: 13,
    active: true,
  },
  {
    group: 'CONSOLE',
    section: 'Console Service & Repairs',
    name: 'General Service + Heating Issue (PS4 / Xbox)',
    description: 'Internal dust clearing, heatsink cleaning, and thermal paste servicing for PS4 and Xbox consoles.',
    onSitePrice: 'Off-site only',
    offSitePrice: '₹1,500',
    materialsNote: 'Customer covers shipping/delivery where applicable.',
    turnaround: '2–3 days',
    sortOrder: 20,
    active: true,
  },
  {
    group: 'CONSOLE',
    section: 'Console Service & Repairs',
    name: 'General Service + Heating Issue (PS5)',
    description: 'Deep cleaning, cooling channel maintenance, and thermal servicing for PlayStation 5.',
    onSitePrice: 'Off-site only',
    offSitePrice: '₹3,000',
    materialsNote: 'Customer covers shipping/delivery where applicable.',
    turnaround: '2–3 days',
    sortOrder: 21,
    active: true,
  },
  {
    group: 'CONSOLE',
    section: 'Console Service & Repairs',
    name: 'OS Flashing (PS4 / PS5 / Xbox)',
    description: 'System software recovery and fresh OS flashing service.',
    onSitePrice: 'Off-site only',
    offSitePrice: '₹700',
    turnaround: '1–2 days',
    sortOrder: 22,
    active: true,
  },
  {
    group: 'CONSOLE',
    section: 'Console Service & Repairs',
    name: 'Disc Drive Repair',
    description: 'Diagnosis and servicing for disc reading, ejection, or mechanical faults.',
    onSitePrice: 'Off-site only',
    offSitePrice: '₹300 – ₹5,000',
    materialsNote: 'Exact quotation depends on fault and replacement parts.',
    turnaround: '2–5 days',
    sortOrder: 23,
    active: true,
  },
  {
    group: 'CONSOLE',
    section: 'Console Service & Repairs',
    name: 'Disc Roller Service',
    description: 'Cleaning and realignment of optical drive feed rollers.',
    onSitePrice: 'Off-site only',
    offSitePrice: '₹300',
    turnaround: '1–2 days',
    sortOrder: 24,
    active: true,
  },
  {
    group: 'CONSOLE',
    section: 'Console Service & Repairs',
    name: 'Deep Noise Remediation',
    description: 'Diagnosis and dampening for excessive fan whine, vibration, or rattle.',
    onSitePrice: 'Off-site only',
    offSitePrice: '₹400',
    turnaround: '1–3 days',
    sortOrder: 25,
    active: true,
  },
  {
    group: 'CONSOLE',
    section: 'Console Service & Repairs',
    name: 'Blue Light Dead (BLOD)',
    description: 'Initial board and power diagnostics for consoles failing to boot past blue light.',
    onSitePrice: 'Off-site only',
    offSitePrice: 'Diagnosis required',
    materialsNote: 'Repair outcome is not guaranteed prior to bench inspection.',
    turnaround: '3–7 days',
    sortOrder: 26,
    active: true,
  },
  {
    group: 'CONSOLE',
    section: 'Storage Upgrades',
    name: 'PS4 Slim 1TB Storage Upgrade',
    description: '1TB storage upgrade installation and system software setup for PS4 Slim.',
    onSitePrice: 'Off-site only',
    offSitePrice: '₹6,000',
    turnaround: '1–2 days',
    sortOrder: 30,
    active: true,
  },
  {
    group: 'CONSOLE',
    section: 'Storage Upgrades',
    name: 'PS4 Pro 2TB Storage Upgrade',
    description: '2TB storage upgrade installation and system software setup for PS4 Pro.',
    onSitePrice: 'Off-site only',
    offSitePrice: '₹10,350',
    turnaround: '1–2 days',
    sortOrder: 31,
    active: true,
  },
  {
    group: 'CONSOLE',
    section: 'Software & Firmware',
    name: 'PS5 Firmware / Jailbreak Service',
    description: 'Firmware assessment and compatible software setup (subject to console firmware version).',
    onSitePrice: 'Off-site only',
    offSitePrice: '₹3,499',
    materialsNote: 'Customer responsible for lawful usage and firmware eligibility.',
    turnaround: '1–2 days',
    sortOrder: 40,
    active: true,
  },
  {
    group: 'CONSOLE',
    section: 'Software & Firmware',
    name: 'PS4 Firmware / Jailbreak Service',
    description: 'Firmware assessment and compatible software setup (subject to console firmware version).',
    onSitePrice: 'Off-site only',
    offSitePrice: '₹599',
    materialsNote: 'Customer responsible for lawful usage and firmware eligibility.',
    turnaround: '1–2 days',
    sortOrder: 41,
    active: true,
  },
];

export const TSPC_CHECKLIST_ITEMS = [
  { key: 'Product Identification', detail: 'Verify exact brand, model, variant, and PCB revision where accessible.' },
  { key: 'Model Verification', detail: 'Match BIOS/firmware readout or physical labels against declared specification.' },
  { key: 'Serial Number Recording', detail: 'Recorded privately in THEOS PC internal records for warranty and traceability.' },
  { key: 'Physical Condition', detail: 'Inspect PCB, backplate, shrouds, fins, brackets, and cosmetic wear.' },
  { key: 'Port Inspection', detail: 'Verify HDMI, DisplayPort, USB, SATA, PCIe gold fingers, and power connectors.' },
  { key: 'Functional Testing', detail: 'Boot test, display output, fan speed control, and normal desktop/load operation.' },
  { key: 'Stress Testing', detail: 'Sustained benchmark/load runs where safe and appropriate for the component.' },
  { key: 'Temperature Observations', detail: 'Record peak core/hotspot readings under ambient test conditions.' },
  { key: 'Component Verification', detail: 'Check RAM/VRAM recognition, storage SMART health, or controller sensor response.' },
  { key: 'Known Faults & Repair History', detail: 'Disclose observed defects, previous servicing, or replaced consumables.' },
];

export const SERVICE_STATUS_PIPELINE = [
  'ENQUIRY RECEIVED',
  'AWAITING INSPECTION',
  'DEVICE RECEIVED',
  'UNDER DIAGNOSIS',
  'QUOTATION SENT',
  'AWAITING CUSTOMER APPROVAL',
  'REPAIR IN PROGRESS',
  'TESTING',
  'COMPLETED',
  'DISPATCHED',
  'CANCELLED',
] as const;

export interface PolicyDocument {
  slug: string;
  title: string;
  lastUpdated: string;
  summary: string;
  sections: { heading: string; paragraphs: string[] }[];
}

export const POLICY_DOCUMENTS: Record<string, PolicyDocument> = {
  terms: {
    slug: 'terms',
    title: 'Terms and Conditions',
    lastUpdated: 'Last updated: December 2026',
    summary:
      'Clear operational terms governing hardware enquiries, custom builds, refurbished sales, marketplace listings, and servicing with THEOS PC Enterprises.',
    sections: [
      {
        heading: '1. About THEOS PC Enterprises',
        paragraphs: [
          'THEOS PC Enterprises is an independently operated PC hardware marketplace, custom PC builder, sourcing network, and computer/console servicing business based in Chennai, Tamil Nadu, India. The business holds MSME/Udyam registration and is not currently GST registered, so GST is not charged or added to listed prices.',
          'THEOS PC is not an officially authorised manufacturer service centre and is not affiliated with, endorsed by, or operated by any external employer or NGO.',
        ],
      },
      {
        heading: '2. Listings, Pricing & Availability',
        paragraphs: [
          'All hardware listings are subject to manual availability confirmation. Prices and stock status may change prior to order confirmation. Please confirm availability directly with THEOS PC via WhatsApp or email before initiating any payment.',
          'Items marked as "Sourced via Dealer" or "Seller Consignment" are identified transparently and are not represented as owned THEOS PC stock until acquired.',
        ],
      },
      {
        heading: '3. New, Pre-Owned & Refurbished Hardware',
        paragraphs: [
          'Every pre-owned, refurbished, or recovered item is clearly labelled as such on its listing page and may show normal cosmetic wear. Testing status, known faults, repair history available to us, and applicable warranty duration are disclosed prior to purchase.',
        ],
      },
      {
        heading: '4. Enquiries, Bookings & Concierge Services',
        paragraphs: [
          'Submitting a Want to Buy (WTB), Want to Sell (WTS), product enquiry, or service booking form creates a service/purchase enquiry only and does not form a binding sale until confirmed in writing by THEOS PC. We reserve the right to inspect, quote, decline, or reject any submission.',
        ],
      },
      {
        heading: '5. Consumer Rights & Governing Law',
        paragraphs: [
          'These terms are governed by the laws of India, including the Consumer Protection Act, 2019, the Consumer Protection (E-Commerce) Rules, 2020, and the Indian Contract Act, 1872. Nothing in these policies limits or waives any mandatory statutory rights available to buyers under Indian law. Any unresolved disputes shall be subject to the jurisdiction of competent courts in Chennai, Tamil Nadu.',
        ],
      },
    ],
  },
  warranty: {
    slug: 'warranty',
    title: 'Warranty Policy',
    lastUpdated: 'Last updated: December 2026',
    summary:
      'How THEOS PC testing warranties, manufacturer warranty pass-throughs, and optional extended coverage work on eligible hardware.',
    sections: [
      {
        heading: '1. Eligibility & Invoice Requirement',
        paragraphs: [
          'Only items explicitly stated as carrying a THEOS PC warranty on the listing and invoice receive THEOS PC warranty coverage. Keep your original invoice—warranty eligibility requires a matching invoice reference, start date, warranty duration, and intact serial number.',
          'Products with active brand/manufacturer warranty are governed directly by the respective manufacturer’s official service policy.',
        ],
      },
      {
        heading: '2. Inspection & Resolution Timeline',
        paragraphs: [
          'Warranty claims require physical inspection and bench verification by THEOS PC. Because used and refurbished parts may require sourcing equivalent components, resolution typically takes 14–28 days from receipt of the item.',
        ],
      },
      {
        heading: '3. Remedy for Qualifying Faults',
        paragraphs: [
          'If a product under active THEOS PC warranty develops an inherent hardware fault not caused by misuse, electrical surge, or physical damage, we will repair it, provide an equivalent-value replacement, or issue a refund of the agreed product price if repair/replacement is not feasible. Shipping terms are confirmed clearly during claim intake.',
        ],
      },
      {
        heading: '4. What Is Not Covered',
        paragraphs: [
          'Warranty does not cover physical/drop damage, liquid spills or corrosion, bent pins caused during installation, power-surge/electrical damage from faulty PSUs or wiring, unauthorised repairs or BIOS tampering, crypto-mining abuse where excluded, or removed/altered serial stickers.',
        ],
      },
      {
        heading: '5. Optional Extended Warranty',
        paragraphs: [
          'Extended coverage may be offered per item and is documented explicitly on the invoice: 5% of product price for standard eligible hardware, 9.2% for items above ₹99,999, and quoted individually for items below ₹20,000. Terms, duration, and exclusions are confirmed in writing before payment.',
        ],
      },
    ],
  },
  returns: {
    slug: 'returns',
    title: 'Returns and Refund Policy',
    lastUpdated: 'Last updated: December 2026',
    summary:
      'Because every item is individually tested and documented before dispatch, we do not offer change-of-mind returns—but defective, DOA, or misdescribed items are fully protected.',
    sections: [
      {
        heading: '1. Tested-Before-Dispatch Policy (No Change-of-Mind Returns)',
        paragraphs: [
          'Every PC build and component is tested, photographed, and confirmed against listing specs before shipping. Because we deal largely in individually sourced, pre-owned, and refurbished hardware, we do not offer voluntary change-of-mind returns or compatibility-assumption refunds once a working item matching its description has been delivered.',
        ],
      },
      {
        heading: '2. Faulty, DOA, or Not-As-Described Items',
        paragraphs: [
          'If an item arrives dead on arrival (DOA), damaged in transit, defective, or materially different from its listing description, contact THEOS PC within 48 hours of delivery with your invoice reference and a continuous, unedited unboxing video showing the sealed package and serial label.',
          'Once verified against our pre-dispatch test and packaging records, we will resolve the issue via repair, equivalent replacement, or a full refund of the product price to your original payment method (or confirmed UPI) within 5–7 business days of receiving the returned item.',
        ],
      },
      {
        heading: '3. How to Raise a Return Request',
        paragraphs: [
          'Message us on WhatsApp (+91 88380 22016) or email theospcenterprises@gmail.com with your invoice ID, unboxing video, and a short summary of the fault. Do not ship an item back before receiving return instructions.',
        ],
      },
      {
        heading: '4. Statutory Consumer Rights',
        paragraphs: [
          'Nothing in this policy restricts your right under the Consumer Protection Act, 2019 to seek repair, replacement, or refund for goods that are defective, deficient, or not as advertised.',
        ],
      },
    ],
  },
  shipping: {
    slug: 'shipping',
    title: 'Shipping and Delivery Policy',
    lastUpdated: 'Last updated: December 2026',
    summary:
      'Pre-dispatch test proof, safe packaging, courier tracking updates over WhatsApp, and clear shipping cost responsibility across India.',
    sections: [
      {
        heading: '1. Courier Selection & Cost Responsibility',
        paragraphs: [
          'Courier partners, transit timelines, and shipping charges are confirmed in writing before dispatch. Optional transit insurance is offered where supported by the carrier. For off-site PC, GPU, or console service bookings (and Refurb & Sell Concierge drop-offs), customers cover shipping/delivery charges both ways unless agreed otherwise.',
        ],
      },
      {
        heading: '2. Pre-Dispatch Proof & WhatsApp Tracking',
        paragraphs: [
          'Before dispatching any order, THEOS PC shares pre-shipment photos/condition proof, packaging verification, and courier AWB tracking updates directly on the buyer’s or seller’s WhatsApp number.',
        ],
      },
      {
        heading: '3. Receiving & Transit Claims',
        paragraphs: [
          'Please inspect outer packaging before accepting delivery and record a continuous, unedited unboxing video showing the shipping label and item condition. If a shipment arrives visibly damaged or tampered with, notify THEOS PC within 48 hours so we can assist with verification and any applicable carrier insurance claim.',
        ],
      },
    ],
  },
  'repair-agreement': {
    slug: 'repair-agreement',
    title: 'Repair and Service Agreement',
    lastUpdated: 'Last updated: December 2026',
    summary:
      'Upfront visit and diagnostic fees, weekend-first scheduling, pre-service documentation, and honest expectations for complex component repairs.',
    sections: [
      {
        heading: '1. Weekend-First Schedule',
        paragraphs: [
          'Repair, cleaning, and on-site visits are operated primarily on weekends (Saturday & Sunday). Submit a booking request anytime—we confirm your exact slot over WhatsApp before any payment or dispatch.',
        ],
      },
      {
        heading: '2. Transparent Upfront Visit & Diagnostic Pricing',
        paragraphs: [
          'Chennai core on-site visit/booking fee is ₹299 flat (outer areas quoted at ₹399–₹499 upfront). On-site full PC diagnosis is ₹699 all-in (including Chennai core travel). Off-site bench PC diagnosis is ₹499. GPU thermal/repair services and all console/controller services are handled off-site on our dedicated test bench only.',
          'Chargeable repairs only begin after you approve the written quotation. If you decline a repair after diagnosis, only the agreed diagnostic fee (and return shipping, if off-site) applies.',
        ],
      },
      {
        heading: '3. Pre-Service Intake & Records',
        paragraphs: [
          'Every device booked for service receives intake documentation recording existing cosmetic condition, serial number (kept private), and before/after service photos.',
        ],
      },
      {
        heading: '4. Complex Board-Level Repairs',
        paragraphs: [
          'Hardware-level GPU repairs, bricked BIOS recovery, and console motherboard faults carry inherent technical risk. Severely damaged or previously repaired boards may not be recoverable, and an existing intermittent fault can fail permanently during testing. We always disclose feasibility transparently before proceeding.',
        ],
      },
    ],
  },
  privacy: {
    slug: 'privacy',
    title: 'Privacy Policy',
    lastUpdated: 'Last updated: December 2026',
    summary:
      'How THEOS PC collects, protects, and lets you manage your personal information in line with India’s Digital Personal Data Protection (DPDP) Act, 2023.',
    sections: [
      {
        heading: '1. Information We Collect & Purpose',
        paragraphs: [
          'We collect only the information needed to respond to your enquiry, service booking, warranty record, or marketplace account: your name, WhatsApp/phone number, optional email, city/PIN code, hardware details, and voluntarily uploaded photos. Serial numbers submitted via WTS or Service forms are stored privately solely for verification and warranty tracking.',
          'If you sign in with Google, Firebase Authentication manages your account ID and verified email. Signed-in enquiries, conversations, seller profiles, verification requests, reviews, reports, and in-app notifications are stored in access-controlled Firestore collections.',
        ],
      },
      {
        heading: '2. Security Safeguards',
        paragraphs: [
          'All traffic runs over HTTPS. Data is protected by role-based Firestore security rules so private enquiries, phone numbers, addresses, serial numbers, dealer contacts, and admin logs are never publicly readable. We do not sell or rent customer data to third parties.',
        ],
      },
      {
        heading: '3. Seller Profiles, Chat, Reviews & Google Feedback',
        paragraphs: [
          'Publishing a seller profile is optional and displays only the display name, city, and bio you choose—never your Google email or private contact details. Do not post phone numbers, addresses, passwords, or payment credentials in public profiles or chat. Marketplace chats are restricted to the two participants in the app (not end-to-end encrypted).',
          'Seller verification is optional; only the approved badge status is public while request notes and emails remain private. Moderated marketplace reviews publish rating, review text, product name, and date without exposing buyer identity. Reports and their responses remain private to the reporter and authorised operators.',
          'Selected Google Business reviews are added manually with reviewer permission, proper attribution, and a link to Google. Contact us anytime to request removal of a displayed review.',
        ],
      },
      {
        heading: '4. Public TSPC Verification Records',
        paragraphs: [
          'Public certificate lookup displays only non-personal hardware inspection details (model, test notes, status, date, and technician name) when queried by an exact Certificate ID.',
        ],
      },
      {
        heading: '5. Your Data Rights & Consent Withdrawal',
        paragraphs: [
          'Under India’s DPDP Act, 2023, you may request access to, correction of, or deletion of your personal data (except records required for active warranties, invoices, or legal compliance) by emailing theospcenterprises@gmail.com. We will respond within our grievance resolution timelines below.',
        ],
      },
    ],
  },
};
