

const isFrench = (document.documentElement.lang || '').toLowerCase().startsWith('fr');
const homePath = isFrench ? '/fr/index.html' : '/es/index.html';
const contactTeamLabel = isFrench ? 'CONTACTEZ NOTRE ÉQUIPE →' : 'CONTACTE CON NUESTRO EQUIPO →';

const accessibilityLabels = isFrench ? {
  backToServices: 'Retour à tous les services',
  featuredServices: 'Services à la une',
  apiSlideshow: 'Diaporama sur l’approvisionnement en API et les ingrédients pharmaceutiques',
  apiIngredientSourcing: 'Services d’approvisionnement en ingrédients pharmaceutiques',
  pharmaSupplyCoordination: 'Coordination de l’approvisionnement pharmaceutique',
  internationalPharmaSourcing: 'Coordination de l’approvisionnement pharmaceutique international',
  sportsSlideshow: 'Diaporama sur la nutrition sportive et les compléments',
  infantSlideshow: 'Présentation des préparations infantiles et de la nutrition des bébés',
  infantNutrition: 'Préparations infantiles et nutrition des bébés',
  infantShowcase: 'Présentation de produit de nutrition infantile',
  reservedSportsBrands: 'Espaces réservés à quatre logos de marques de nutrition sportive',
  reservedInfantBrands: 'Espaces réservés à quatre marques de nutrition infantile ou références de projets',
  serviceSlideshow: 'présentation du service',
  serviceVisual: 'visuel du service',
  africanMarkets: 'Pages des marchés africains',
  globalProducts: 'Produits mondiaux, opportunités mondiales',
  productPortfolio: 'Portefeuille mondial de produits',
  brandIngredientsExport: 'Solutions mondiales de marques, ingrédients et exportation',
  brandAcquisition: 'Acquisition et enregistrement de marques',
  sportsNutrition: 'Nutrition sportive',
  internationalSportsBrands: 'Marques internationales de nutrition sportive'
} : {
  backToServices: 'Volver a todos los servicios',
  featuredServices: 'Servicios destacados',
  apiSlideshow: 'Presentación de servicios de abastecimiento de API e ingredientes farmacéuticos',
  apiIngredientSourcing: 'Servicios de abastecimiento de ingredientes farmacéuticos',
  pharmaSupplyCoordination: 'Coordinación del suministro farmacéutico',
  internationalPharmaSourcing: 'Coordinación internacional del abastecimiento farmacéutico',
  sportsSlideshow: 'Presentación de nutrición deportiva y suplementos',
  infantSlideshow: 'Presentación de fórmulas infantiles y nutrición para bebés',
  infantNutrition: 'Fórmula infantil y nutrición para bebés',
  infantShowcase: 'Presentación de productos de nutrición infantil',
  reservedSportsBrands: 'Espacios reservados para cuatro logotipos de marcas deportivas',
  reservedInfantBrands: 'Espacios reservados para cuatro marcas de nutrición infantil o referencias de proyectos',
  serviceSlideshow: 'presentación del servicio',
  serviceVisual: 'visual del servicio',
  africanMarkets: 'Páginas de mercados africanos',
  globalProducts: 'Productos globales, oportunidades globales',
  productPortfolio: 'Cartera global de productos',
  brandIngredientsExport: 'Soluciones globales de marcas, ingredientes y exportación',
  brandAcquisition: 'Adquisición y registro de marcas',
  sportsNutrition: 'Nutrición deportiva',
  internationalSportsBrands: 'Marcas internacionales de nutrición deportiva'
};

const serviceItems = [
  { name: 'Brand Registration', icon: 'gem', slug: 'brand-registration', paragraphs: ['Niaz Net Tehran supports brand owners and business partners through the commercial planning and coordination required to introduce a brand into a target market. We help clarify market objectives, identify the appropriate local route, and coordinate discussions with relevant commercial and regulatory stakeholders.', 'From initial assessment to follow-up with partners and documentation teams, our role is to keep the process organized, transparent, and aligned with the brand owner’s goals. Registration requirements and approval timelines depend on the product category and the competent authorities in each market.'] },
  { name: 'Sports Nutrition & Supplements', icon: 'dumbbell', slug: 'sports-nutrition', paragraphs: ['We help businesses explore representation opportunities with international sports nutrition and supplement brands, while coordinating commercial discussions with brand owners and potential market partners.', 'We also coordinate bulk sourcing opportunities for sports powders, vitamins, wellness supplements, and diet-related food products. Product specifications, quantities, supplier terms, and market requirements are reviewed for each opportunity.'] },
  { name: 'Infant Formula & Nutrition', icon: 'baby', slug: 'infant-formula', paragraphs: ['Niaz Net Tehran facilitates business development and sourcing discussions for infant formula and baby nutrition products with manufacturers and prospective market partners. We help coordinate product information, commercial terms, supply expectations, and the communication required to assess a potential distribution relationship.', 'Because infant nutrition is a highly regulated category, product eligibility, labeling, registrations, and import conditions must be reviewed for each destination market. We coordinate the relevant stakeholders so commercial planning and regulatory review can progress in a structured way.', 'Specialized Ingredient Sourcing: We facilitate sourcing inquiries with established international suppliers for key infant-formula ingredients, including DHA (Docosahexaenoic Acid), ARA (Arachidonic Acid), other essential fatty acids, and selected vitamins and micronutrients. Upon request, we coordinate supplier discussions and requests for technical specifications, Certificates of Analysis (CoA), stability data, and packaging details. Availability, grade suitability, supplier qualification, and regulatory acceptance are subject to confirmation for each project and destination market.'] },
  { name: 'Cosmoderma (Botox & Dermal Fillers)', icon: 'stethoscope', slug: 'cosmoderma', paragraphs: ['Niaz Net Tehran supports brand registration and market development for aesthetic medicine and cosmoderma products, including botulinum toxin (Botox) and dermal fillers. We coordinate with brand owners and qualified manufacturers to explore product portfolios, target markets, documentation needs, and suitable commercial partners.', 'Our capabilities include coordination for brand registration, sourcing of suitable raw materials, and discussions with qualified partners regarding production-line setup or local manufacturing. Product eligibility, quality requirements, and regulatory approvals must be confirmed for each destination market before commercial activity.'] },
  { name: 'API', icon: 'flask', slug: 'api-supply', paragraphs: ['We support sourcing and commercial coordination for Active Pharmaceutical Ingredients (APIs) and selected pharmaceutical raw materials, connecting buyers with manufacturers and suppliers for evaluation. Coordination may cover product specifications, quality documentation requests, quotations, minimum order quantities, and supply terms.', 'Supplier qualification and technical acceptance remain subject to the buyer’s quality requirements and applicable regulations. We help keep communication and documentation requests organized so the relevant quality, regulatory, procurement, and commercial teams can evaluate the opportunity efficiently.'] },
  { name: 'Medical Devices & Healthcare Equipment', icon: 'stethoscope', slug: 'medical-devices', paragraphs: ['We support commercial sourcing and market-development discussions for medical devices and healthcare equipment, helping manufacturers and potential distributors assess product fit, target channels, and local partner opportunities.', 'Our coordination can include product portfolio discussions, quotation and supply-term follow-up, and requests for technical and regulatory documentation. Product registration, conformity, and import requirements are assessed according to the destination market and the specific device category.'] },
  { name: 'CBD_NON THC Products & Market Coordination', icon: 'leaf', slug: 'cbd-products', paragraphs: ['Niaz Net Tehran can coordinate preliminary commercial discussions for CBD_NON THC-related products where the product category and intended market allow such activity. Early-stage work may include clarifying product specifications, identifying potential business counterparts, and mapping the questions that must be resolved before a transaction can proceed.', 'CBD_NON THC laws and product classifications vary significantly by jurisdiction and product type. No sourcing, import, distribution, or marketing activity should proceed until legality, licensing, product status, and all applicable regulatory requirements have been independently confirmed for the relevant markets.'] },
  { name: 'Import & Export Services', icon: 'package-check', slug: 'import-export', paragraphs: ['We coordinate import and export opportunities between suppliers, manufacturers, buyers, and distribution partners across international markets. Support may include supplier and buyer communication, quotation collection, commercial-term coordination, document follow-up, and coordination with freight, customs, and logistics parties.', 'Each transaction is assessed according to the product, origin and destination markets, applicable trade rules, and agreed Incoterms. Customs clearance, permits, payment arrangements, shipping, and compliance are handled with the relevant authorized parties; specific requirements and responsibilities are confirmed before execution.'] },
  { name: isFrench ? 'Représentation Exclusive & Brand Representation' : 'Representación Exclusiva & Brand Representation', icon: 'handshake', slug: 'exclusive-agency', paragraphs: ['We help manufacturers and brand owners explore exclusive agency arrangements with suitable local partners. The process can include market and partner assessment, territory and channel discussions, commercial planning, and coordination of the negotiation process.', 'Agency arrangements are structured around clearly defined products, territories, responsibilities, performance expectations, and contract terms. We aim to align the parties on a practical framework for long-term market development while ensuring that final commitments are recorded in an agreed written contract.'] },
  { name: 'Business Development', icon: 'chart-no-axes-combined', slug: 'business-development', paragraphs: ['Niaz Net Tehran helps companies identify and develop commercial opportunities through structured outreach, partner engagement, market prioritization, and follow-up with relevant stakeholders. We focus on connecting business objectives with practical opportunities for cooperation and revenue growth.', 'Depending on the project, support may include preparing a development roadmap, coordinating meetings, evaluating potential partners, and maintaining a clear pipeline of next steps. Scope, targets, and reporting expectations are agreed with the client before work begins.'] },
  { name: 'Private Chamber of Commerce', icon: 'landmark', slug: 'chamber-of-commerce', paragraphs: ['We facilitate business-to-business engagement and trade-network development with relevant chambers of commerce, industry associations, and institutional stakeholders, where appropriate. This can help companies identify networking opportunities, understand the business environment, and establish contact with potential commercial counterparts.', 'Our role is coordination and relationship support, not a claim of official affiliation or guaranteed access. Any formal membership, endorsement, certification, or institutional service is subject to the relevant organization’s own process and approval.'] },
  { name: isFrench ? 'Accès au Marché Strategy & Solutions' : 'Entrada al Mercado Strategy & Solutions', icon: 'map-pinned', slug: 'market-entry', paragraphs: ['We help companies assess how to enter a new market by clarifying target customer segments, routes to market, potential partners, competitive considerations, and commercial priorities. The goal is to translate a broad expansion objective into a practical sequence of decisions and actions.', 'Depending on the project, we can coordinate market information gathering, partner discussions, distribution planning, and regulatory questions with specialist stakeholders. Recommendations are tailored to the product category, the destination market, and the client’s available resources and risk appetite.'] },
  { name: 'Licensing & Strategic Partnerships', icon: 'handshake', slug: 'licensing-partnerships', paragraphs: ['We support the development of licensing and strategic partnership opportunities between rights holders, manufacturers, technology owners, and local commercial partners. This may include coordinating introductory discussions, clarifying the intended scope of cooperation, and organizing commercial and technical information for review.', 'Potential agreements can address territory, permitted use, responsibilities, intellectual property, quality expectations, milestones, and commercial terms. Legal, regulatory, and technical review should be completed by the relevant qualified advisers before any binding agreement is signed.'] },
  { name: 'Pharmaceutical Finished Products', icon: 'pill', slug: 'pharmaceutical-products', paragraphs: ['We coordinate commercial discussions for pharmaceutical finished products between manufacturers, buyers, and potential distribution partners. Depending on the opportunity, support may include product portfolio review, supplier communication, quotation requests, supply planning, and coordination of required product information.', 'Product availability, marketing authorization, import eligibility, quality requirements, and supply terms must be confirmed for each market and product. Our role is to facilitate communication among commercial, quality, regulatory, and logistics stakeholders rather than replace their formal approvals.'] },
  { name: 'Product Registration & Dossier Coordination', icon: 'file-check', slug: 'product-registration', paragraphs: ['We coordinate the collection and follow-up of product registration documents and technical dossiers between manufacturers, brand owners, and local regulatory teams. This can include tracking requested documents, clarifying formats, organizing open questions, and following up on pending items.', 'Required documents, submission formats, translations, legalization, and review timelines depend on the product and the destination authority. Final dossier content and regulatory submissions must be validated by the responsible manufacturer and authorized regulatory professionals.'] },
  { name: 'Regulatory Affairs & Compliance Coordination', icon: 'shield-check', slug: 'regulatory-affairs', paragraphs: ['We help coordinate communication around regulatory requirements for products entering or expanding within target markets. This may include organizing documentation requests, tracking regulatory questions, and aligning manufacturers, local representatives, and regulatory specialists.', 'Regulatory decisions and approvals remain the responsibility of the competent authorities and appropriately authorized professionals. Our coordination is intended to improve visibility and follow-up, while product-specific requirements are confirmed case by case.'] },
  { name: 'Contract Manufacturing (FCM & CMO)', icon: 'factory', slug: 'contract-manufacturing', paragraphs: ['We facilitate discussions between companies seeking contract manufacturing and manufacturers with potentially suitable capabilities. Coordination may include product and capacity requirements, manufacturing scope, quality documentation requests, timelines, packaging needs, and preliminary commercial terms.', 'Manufacturing suitability, quality agreements, audits, technical transfer, validation, and applicable GMP or other standards must be evaluated by the responsible technical and quality teams. Any manufacturing relationship proceeds only after the parties complete due diligence and agree on contractual responsibilities.'] },
  { name: isFrench ? 'Transfert de Technologie & Local Production' : 'Transferencia de Tecnología & Local Production', icon: 'workflow', slug: 'technology-transfer', paragraphs: ['We help coordinate technology-transfer opportunities between technology owners, product developers, and prospective local manufacturers. Early discussions can clarify the proposed scope, technical information required, production objectives, and the parties’ roles in evaluating feasibility.', 'A successful transfer may require technical assessment, intellectual-property review, quality planning, training, validation, and regulatory approval. These workstreams are defined with the relevant experts and captured in the final project and contractual documents.'] },
  { name: 'International Business Development', icon: 'globe', slug: 'international-business-development', paragraphs: ['We help companies build cross-border business relationships and explore opportunities across selected international markets. Our work can include coordinating introductions, supporting partner evaluation, aligning commercial expectations, and following up on opportunities across different markets.', 'International projects often involve different business practices, documentation needs, regulatory conditions, and logistics constraints. We help maintain a coordinated process and clear communication, while transaction-specific obligations are confirmed by the relevant parties and advisers.'] },
  { name: 'Supply Chain Solutions', icon: 'truck', slug: 'supply-chain-solutions', paragraphs: ['We coordinate supply-chain communication among buyers, suppliers, manufacturers, freight providers, and other relevant parties. Depending on the project, this may include order and shipment follow-up, documentation tracking, delivery planning, and escalation of outstanding commercial or operational questions.', 'The exact scope depends on the transaction, product requirements, and the parties’ responsibilities. Shipping, customs, insurance, and handling arrangements are confirmed with the authorized providers and documented before dispatch.'] },
  { name: isFrench ? 'Marque de Distributeur & Own-Développement de Marque' : 'Marca Privada & Own-Desarrollo de Marca', icon: 'tags', slug: 'private-label', paragraphs: ['We support businesses interested in developing products under their own brand by coordinating discussions with potential manufacturers and suppliers. The process may cover product concept, specifications, packaging options, target pricing, minimum order quantities, and preliminary production timelines.', 'Final feasibility depends on manufacturer capability, product category, intellectual-property and trademark considerations, quality requirements, and destination-market regulations. We help structure the discussions so the client can assess options before committing to development or production.'] },
  { name: 'Pet Food & Animal Nutrition', icon: 'paw', slug: 'pet-food', paragraphs: ['Niaz Net Tehran supports commercial sourcing and market-development discussions for pet food, treats, and animal nutrition products, helping manufacturers connect with importers, distributors, retailers, and other suitable partners in target markets. We can coordinate portfolio introductions, product specifications, quotation requests, packaging and private-label discussions, and supply expectations.', 'Product registration, ingredient rules, labeling, veterinary and feed requirements, and import eligibility vary by destination market. Each opportunity should be reviewed with the responsible manufacturer and qualified local specialists before supply or market launch.'] },
  
  { name: 'Nutraceuticals & Wellness Products', icon: 'leaf', slug: 'nutraceuticals', paragraphs: ['We support commercial sourcing and market-development discussions for nutraceuticals, wellness products, and related categories, connecting potential buyers with manufacturers and business partners for evaluation.', 'Product classification, permitted claims, labeling, quality documentation, and import eligibility differ by market. Each opportunity should be reviewed against applicable rules and the client’s technical and commercial requirements before any market launch.'] }
];

const localizedServiceNames = isFrench ? {
  'brand-registration': 'Enregistrement de marques',
  'sports-nutrition': 'Nutrition sportive et compléments',
  'infant-formula': 'Nutrition infantile et préparations',
  'cosmoderma': 'Cosmoderma (toxine botulique et produits de comblement)',
  'api-supply': 'API et matières premières pharmaceutiques',
  'medical-devices': 'Dispositifs médicaux et équipements de santé',
  'cbd-products': 'Produits CBD sans THC',
  'import-export': 'Services d’importation et d’exportation',
  'exclusive-agency': 'Représentation exclusive',
  'business-development': 'Développement commercial',
  'chamber-of-commerce': 'Chambre de commerce privée',
  'market-entry': 'Stratégie et solutions d’entrée sur le marché',
  'licensing-partnerships': 'Licences et partenariats stratégiques',
  'pharmaceutical-products': 'Produits pharmaceutiques finis',
  'product-registration': 'Enregistrement des produits et coordination des dossiers',
  'regulatory-affairs': 'Affaires réglementaires et conformité',
  'contract-manufacturing': 'Fabrication à façon (FCM et CMO)',
  'technology-transfer': 'Transfert de technologie et production locale',
  'international-business-development': 'Développement commercial international',
  'supply-chain-solutions': 'Solutions de chaîne d’approvisionnement',
  'private-label': 'Marque de distributeur et développement de marque',
  'pet-food': 'Alimentation et nutrition animales',
  'nutraceuticals': 'Nutraceutiques et produits de bien-être'
} : {
  'brand-registration': 'Registro de marcas',
  'sports-nutrition': 'Nutrición deportiva y suplementos',
  'infant-formula': 'Fórmula infantil y nutrición',
  'cosmoderma': 'Cosmoderma (toxina botulínica y rellenos dérmicos)',
  'api-supply': 'API y materias primas farmacéuticas',
  'medical-devices': 'Dispositivos médicos y equipos sanitarios',
  'cbd-products': 'Productos de CBD sin THC',
  'import-export': 'Servicios de importación y exportación',
  'exclusive-agency': 'Representación exclusiva',
  'business-development': 'Desarrollo empresarial',
  'chamber-of-commerce': 'Cámara de comercio privada',
  'market-entry': 'Estrategia y soluciones de entrada al mercado',
  'licensing-partnerships': 'Licencias y alianzas estratégicas',
  'pharmaceutical-products': 'Productos farmacéuticos terminados',
  'product-registration': 'Registro de productos y coordinación de expedientes',
  'regulatory-affairs': 'Asuntos regulatorios y cumplimiento',
  'contract-manufacturing': 'Fabricación por contrato (FCM y CMO)',
  'technology-transfer': 'Transferencia de tecnología y producción local',
  'international-business-development': 'Desarrollo empresarial internacional',
  'supply-chain-solutions': 'Soluciones de cadena de suministro',
  'private-label': 'Marca propia y desarrollo de marca',
  'pet-food': 'Alimentación y nutrición animal',
  'nutraceuticals': 'Nutracéuticos y productos de bienestar'
};
serviceItems.forEach(item => { if (localizedServiceNames[item.slug]) item.name = localizedServiceNames[item.slug]; });

const serviceGrid = document.getElementById('serviceGrid');

const serviceDisplayLabels = {
  'brand-registration': localizedServiceNames['brand-registration'],
  'api-supply': 'API',
  'sports-nutrition': isFrench ? 'Nutrition sportive' : 'Nutrición deportiva',
  'infant-formula': isFrench ? 'Nutrition infantile' : 'Nutrición infantil',
  'cbd-products': isFrench ? 'CBD sans THC' : 'CBD sin THC',
  'business-development': isFrench ? 'Développement commercial' : 'Desarrollo empresarial',
  'pharmaceutical-products': isFrench ? 'Produits pharmaceutiques' : 'Productos farmacéuticos',
  'nutraceuticals': isFrench ? 'Vitamines et compléments' : 'Vitaminas y suplementos',
  'pet-food': isFrench ? 'Alimentation animale' : 'Alimentación animal',
  'medical-devices': isFrench ? 'Dispositifs médicaux' : 'Dispositivos médicos',
  'technology-transfer': isFrench ? 'Transfert de technologie' : 'Transferencia de tecnología',
  'private-label': isFrench ? 'Marque de distributeur' : 'Marca propia',
  'contract-manufacturing': isFrench ? 'Fabrication à façon' : 'Fabricación por contrato',
  'cosmoderma': 'Cosmoderma',
  'regulatory-affairs': isFrench ? 'Affaires réglementaires' : 'Asuntos regulatorios',
  'licensing-partnerships': isFrench ? 'Licences et partenariats' : 'Licencias y alianzas',
  'supply-chain-solutions': isFrench ? 'Chaîne d’approvisionnement' : 'Cadena de suministro'
};
window.renderNiazServiceGrid({
  items: serviceItems,
  labels: serviceDisplayLabels,
  vipLabels: {
    "chamber-of-commerce": localizedServiceNames['chamber-of-commerce'],
    "exclusive-agency": localizedServiceNames['exclusive-agency'],
    "market-entry": localizedServiceNames['market-entry']
  },
  routeMode: 'query',
  queryPrefix: isFrench ? '/fr/' : '/es/',
  importExportLabel: isFrench ? 'IMPORTATION / EXPORTATION' : 'IMPORTACIÓN / EXPORTACIÓN'
});

// Service detail views load in the current tab, powered by this single HTML file.
const requestedService = new URLSearchParams(window.location.search).get('service');
if (requestedService) {
  const selectedService = serviceItems.find(item => item.slug === requestedService);
  if (selectedService) {
    document.title = `${selectedService.name} | NIAZ NET TEHRAN`;
    const main = document.querySelector('main');
    if (requestedService === 'brand-registration') {
      main.innerHTML = `
      <section class="hero brand-registration-page" id="home">
        <div class="container hero-inner">
          <div class="hero-copy">
            <div class="eyebrow">NIAZ NET · INTERNATIONAL BRAND PARTNERSHIPS</div>
            <h1>Find the Right Brand. <span>Unlock New Markets.</span></h1>
            <p>From international brand partnerships to brand registration and market growth, we help turn your business ambitions into practical opportunities.</p>
            <div class="hero-actions service-page-actions">
              <a class="btn" href="${homePath}#services" aria-label="${accessibilityLabels.backToServices}">← BACK TO ALL SERVICES</a>
              <a class="btn btn-outline" href="mailto:info@niaznet.net?subject=Business%20Inquiry">${contactTeamLabel}</a>
            </div>
          </div>
          <div class="hero-showcase" aria-label="${accessibilityLabels.featuredServices}">
            <div class="showcase-image active"><img src="/images/00 -Global Products, Global Opportunities.png" alt="${accessibilityLabels.globalProducts}" onerror="this.closest('.showcase-image').classList.add('image-missing')"></div>
            <div class="showcase-image"><img src="/images/08 -all 2 .png" alt="${accessibilityLabels.productPortfolio}" onerror="this.closest('.showcase-image').classList.add('image-missing')"></div>
            <div class="showcase-image"><img src="/images/10-Global Brand, Ingredients, and Export Solutions.png" alt="${accessibilityLabels.brandIngredientsExport}" onerror="this.closest('.showcase-image').classList.add('image-missing')"></div>
            <div class="showcase-image"><img src="/images/11-brand-acquisition-registration.png" alt="${accessibilityLabels.brandAcquisition}" onerror="this.closest('.showcase-image').classList.add('image-missing')"></div>
</div>
        </div>
      </section>
      <section class="container section brand-registration-details" style="padding-top:24px;max-width:1120px">
        <div class="panel brand-registration-copy" style="padding:clamp(24px,4vw,46px);font-size:15px;line-height:1.85;color:var(--muted)">
          <h2 class="brand-registration-kicker">YOUR BRAND. YOUR MARKET. YOUR NEXT OPPORTUNITY.</h2>
          <h3 class="brand-registration-subtitle">Build stronger brand partnerships with NIAZ NET</h3>
          <p class="brand-registration-intro">With business reach and coordination across <strong>IRAN, Türkiye and Spain</strong>, NIAZ NET helps companies connect with established international brands, explore commercial agreements and representation opportunities, and pursue brand acquisition and registration for their target markets. We bring the conversations, market goals and next steps together—so your business can move forward with greater clarity and confidence.</p>

          <h3 class="brand-registration-question">Already own a brand?</h3>
          <p>We can help you develop its presence in your target market, identify suitable distributors and commercial partners, strengthen market positioning, and explore new routes to visibility and sustainable growth.</p>

          <h3 class="brand-registration-question">Looking for an international brand for your products?</h3>
          <p>We can help identify brands that fit your product portfolio and business goals, facilitate introductions and commercial discussions, and coordinate the steps toward potential brand representation, acquisition and market registration.</p>

          <p class="brand-registration-disclaimer">Every opportunity is assessed individually; agreements depend on the brand owner’s approval and applicable market requirements.</p>

          <h3 class="brand-registration-categories-title">Brand categories we support</h3>
          <div class="brand-category-grid">
            <div class="brand-category-item"><strong>Pharmaceutical brands</strong><span>Prescription and non-prescription product portfolios, subject to local requirements.</span></div>
            <div class="brand-category-item"><strong>Cosmetics &amp; personal care</strong><span>Beauty, skincare, cosmetic and personal hygiene products.</span></div>
            <div class="brand-category-item"><strong>Sports &amp; performance nutrition</strong><span>Sports brands, sports supplements and protein powders.</span></div>
            <div class="brand-category-item"><strong>Vitamins &amp; dietary supplements</strong><span>Vitamins, minerals and nutritional supplement brands.</span></div>
            <div class="brand-category-item"><strong>Aesthetic medicine &amp; dermatology</strong><span>Botulinum toxin products, dermal fillers, creams and dermatology ranges.</span></div>
            <div class="brand-category-item"><strong>Medical devices &amp; healthcare equipment</strong><span>Medical technologies, devices and healthcare product portfolios.</span></div>
          </div>

          <p class="brand-registration-closing">Whether you are preparing to launch a product, searching for a trusted international brand, or ready to take an existing brand into its next stage of growth, NIAZ NET can help you explore the right connections and map out the next steps.</p>

          <div class="brand-registration-actions">
            <a class="btn" href="mailto:info@niaznet.net?subject=Brand%20Registration%20and%20International%20Brand%20Partnerships">LET’S DISCUSS YOUR BRAND →</a>
            <a class="btn btn-outline" href="${homePath}#services">← BACK TO ALL SERVICES</a>
          </div>
          <p class="brand-registration-footnote">Brand availability, commercial agreements, product registration and market access are subject to brand-owner decisions and the relevant regulatory authorities in each market.</p>
        </div>
      </section>`;
    } else if (requestedService === 'api-supply') {
      document.title='API & Pharmaceutical Ingredients | NIAZ NET';
      main.innerHTML=`<section class="hero brand-registration-page"><div class="container hero-inner"><div class="hero-copy"><div class="eyebrow">NIAZ NET · API &amp; PHARMACEUTICAL INGREDIENTS</div><h1>Pharmaceutical Ingredients. <span>Qualified Supply Opportunities.</span></h1><p>Search our working portfolio of active pharmaceutical ingredients and selected pharmaceutical intermediates. Filter by material type and identify products for a focused sourcing inquiry.</p>
<div class="hero-actions service-page-actions"><a class="btn" href="${homePath}#services" aria-label="${accessibilityLabels.backToServices}">← BACK TO ALL SERVICES</a><a class="btn btn-outline" href="mailto:info@niaznet.net?subject=API%20Inquiry">${contactTeamLabel}</a></div></div><div class="hero-showcase" aria-label="${accessibilityLabels.apiSlideshow}"><div class="showcase-image active"><img src="/images/14-api-pharmaceutical-ingredients.png" alt="${accessibilityLabels.apiIngredientSourcing}"></div><div class="showcase-image"><img src="/images/08 -all 2 .png" alt="${accessibilityLabels.pharmaSupplyCoordination}" loading="lazy"></div><div class="showcase-image"><img src="/images/00 -Global Products, Global Opportunities.png" alt="${accessibilityLabels.internationalPharmaSourcing}" loading="lazy"></div></div></div></section>
      <section class="container section" style="max-width:1180px;padding-top:24px"><div class="panel" style="padding:28px"><div class="eyebrow">PRODUCT PORTFOLIO</div><h2>Search the API &amp; Ingredients Catalogue</h2><p style="color:var(--muted);line-height:1.8">API means Active Pharmaceutical Ingredient. Intermediates are materials or processed forms used during manufacturing. Excipients are non-active formulation ingredients. Confirm final classification, grade and specifications with the supplier.</p>
      <div style="display:flex;gap:12px;flex-wrap:wrap;margin:18px 0"><input id="apiSearchInput" type="search" placeholder="Search product name..." style="flex:2;min-width:220px;padding:12px"><select id="apiCategoryFilter" style="flex:1;min-width:160px;padding:12px"><option value="All">All</option></select><select id="apiSortDirection" style="padding:12px"><option value="asc">A to Z</option><option value="desc">Z to A</option></select></div>
      <p id="apiResultsCount" aria-live="polite">Loading catalogue…</p><div style="overflow-x:auto"><table id="apiCatalogTable" style="width:100%;min-width:480px;border-collapse:collapse;text-align:left"><thead><tr><th data-sort="number">NO. ↕</th><th data-sort="name">PRODUCT / MATERIAL ↕</th><th data-sort="category">CATEGORY ↕</th></tr></thead><tbody id="apiCatalogBody"></tbody></table></div><p id="apiNoResults" style="display:none">No matching materials found.</p>
      <p style="margin-top:22px;color:var(--muted);line-height:1.8">Catalogue classification is indicative and based on the material name and typical pharmaceutical use. Some materials may have a different regulatory role depending on formulation, grade, concentration and intended use. Confirm the current supplier specification, compendial standard and regulatory classification before procurement.</p><div class="sports-nutrition-actions"><a class="btn" href="mailto:info@niaznet.net?subject=API%20Sourcing%20Inquiry">SEND AN API INQUIRY →</a><a class="btn btn-outline" href="${homePath}#services">← BACK TO ALL SERVICES</a></div></div></section>
      <style>#apiCatalogTable th,#apiCatalogTable td{padding:12px;border-bottom:1px solid var(--border);font-size:13px}#apiCatalogTable th{cursor:pointer;color:var(--text)}#apiCatalogTable td{color:var(--muted)}@media(max-width:650px){#apiSearchInput,#apiCategoryFilter,#apiSortDirection{width:100%;flex:auto}}</style>`;
      (async()=>{const status=document.getElementById('apiResultsCount');try{const r=await fetch('api-catalog.json');if(!r.ok)throw Error('load failed');const baseData=await r.json();
const data=baseData;
const categoryLabels=isFrench?{API:'API',Intermediate:'Intermédiaire',Excipient:'Excipient','Human APIs':'API à usage humain','Veterinary APIs':'API vétérinaires','Pharmaceutical Intermediates':'Intermédiaires pharmaceutiques','Specialty Chemicals & Catalysts':'Produits chimiques de spécialité et catalyseurs'}:{API:'API',Intermediate:'Intermedio',Excipient:'Excipiente','Human APIs':'API humanos','Veterinary APIs':'API veterinarios','Pharmaceutical Intermediates':'Intermedios farmacéuticos','Specialty Chemicals & Catalysts':'Productos químicos especiales y catalizadores'};

const search=document.getElementById('apiSearchInput'),filter=document.getElementById('apiCategoryFilter'),dir=document.getElementById('apiSortDirection'),body=document.getElementById('apiCatalogBody'),empty=document.getElementById('apiNoResults');filter.innerHTML='<option value="All">'+(isFrench?'Toutes les catégories':'Todas las categorías')+'</option>'+Array.from(new Set(data.map(x=>x.category))).sort().map(category=>'<option value="'+category+'">'+(categoryLabels[category]||category)+'</option>').join('');let key='name',asc=true;function render(){const q=search.value.toLowerCase().trim(),cat=filter.value;let a=data.map((x,i)=>({...x,n:i+1})).filter(x=>(cat==='All'||x.category===cat)&&(!q||(x.name+' '+x.category).toLowerCase().includes(q)));a.sort((x,y)=>{const z=key==='number'?x.n-y.n:String(x[key]).localeCompare(String(y[key]));return asc?z:-z});body.innerHTML=a.map(x=>'<tr><td>'+x.n+'</td><td>'+x.name+'</td><td>'+x.category+'</td></tr>').join('');status.textContent='Showing '+a.length+' of '+data.length+' materials';empty.style.display=a.length?'none':'block'}search.addEventListener('input',render);filter.addEventListener('change',render);dir.addEventListener('change',()=>{asc=dir.value==='asc';render()});document.querySelectorAll('#apiCatalogTable th[data-sort]').forEach(t=>t.addEventListener('click',()=>{if(key===t.dataset.sort)asc=!asc;else{key=t.dataset.sort;asc=true}dir.value=asc?'asc':'desc';render()}));render()}catch(e){status.textContent='Catalogue could not be loaded. Contact our team.'}})();
    } else if (requestedService === 'sports-nutrition') {
      main.innerHTML = `
      <section class="hero brand-registration-page sports-nutrition-page" id="home">
        <div class="container hero-inner">
          <div class="hero-copy">
            <div class="eyebrow">NIAZ NET · SPORTS NUTRITION &amp; BULK SUPPLY</div>
            <h1>Build Your Sports Portfolio. <span>Unlock New Opportunities.</span></h1>
            <p>From international sports nutrition brand representation to bulk powder sourcing, we help businesses explore commercial opportunities and develop their product portfolios.</p>
            <div class="hero-actions service-page-actions">
              <a class="btn" href="${homePath}#services" aria-label="${accessibilityLabels.backToServices}">← BACK TO ALL SERVICES</a>
              <a class="btn btn-outline" href="mailto:info@niaznet.net?subject=Business%20Inquiry">${contactTeamLabel}</a>
            </div>
          </div>
          <div class="hero-showcase" aria-label="${accessibilityLabels.sportsSlideshow}">
            <div class="showcase-image active"><img src="/images/00 -Global Products, Global Opportunities.png" alt="${accessibilityLabels.globalProducts}" onerror="this.closest('.showcase-image').classList.add('image-missing')"></div>
            <div class="showcase-image"><img src="/images/03-sports-nutrition.png" alt="${accessibilityLabels.sportsNutrition}" onerror="this.closest('.showcase-image').classList.add('image-missing')"></div>
            <div class="showcase-image"><img src="/images/12-international-sports-brands.png" alt="${accessibilityLabels.internationalSportsBrands}" onerror="this.closest('.showcase-image').classList.add('image-missing')"></div>
</div>
        </div>
      </section>
      <section class="container section brand-registration-details" style="padding-top:24px;max-width:1120px">
        <div class="panel brand-registration-copy sports-nutrition-copy" style="padding:clamp(24px,4vw,46px);font-size:15px;line-height:1.85;color:var(--muted)">
          <h2 class="brand-registration-kicker">SPORTS NUTRITION. SMART SOURCING. NEW MARKETS.</h2>
          <h3 class="brand-registration-subtitle">Grow your product portfolio with NIAZ NET</h3>
          <p class="brand-registration-intro">With business reach and coordination across <strong>IRAN, Türkiye and Spain</strong>, NIAZ NET helps companies explore international brand opportunities and coordinate product sourcing for sports nutrition, supplements, and health-oriented food products. We bring commercial conversations, sourcing needs, and market objectives together so your business can move forward with greater clarity.</p>

          <div class="sports-service-block">
            <h3>Sports nutrition &amp; supplement brands</h3>
            <p>We help businesses identify suitable international sports nutrition brands, connect with brand owners, and explore representation agreements and commercial partnerships for target markets. Each opportunity is assessed around your product portfolio, business goals, and intended market.</p>
          </div>

          <div class="sports-service-block">
            <h3>Bulk sports powder supply</h3>
            <p>For manufacturers, packers, and supplement distributors, we coordinate bulk sourcing opportunities for sports powders and performance nutrition products. Product type, technical specifications, order quantities, supplier terms, and documentation needs are reviewed according to each business requirement.</p>
          </div>

          <div class="sports-service-block">
            <h3>Vitamins, wellness supplements &amp; diet-related foods</h3>
            <p>We also help businesses explore brand representation and bulk sourcing opportunities for vitamin products, health-oriented supplements, and food products related to diet and healthy living. Potential supply and partnership options are considered according to the product category, supplier capabilities, and target-market requirements.</p>
          </div>

          <p class="sports-nutrition-disclaimer">All brand representation and supply opportunities are subject to the brand owner’s or supplier’s approval, commercial terms, product availability, and applicable regulatory requirements in the destination market.</p>

          <h3 class="brand-registration-categories-title">Sports brand experience &amp; portfolio</h3>
          <p>Selected sports brands and brand-partnership experience can be presented here. The four spaces below are reserved for brand logos and can be updated when the preferred brands are confirmed.</p>
          <div class="sports-brand-grid" aria-label="${accessibilityLabels.reservedSportsBrands}">
            <div class="sports-brand-placeholder"><span>SPORTS BRAND LOGO 01<br>To be added</span></div>
            <div class="sports-brand-placeholder"><span>SPORTS BRAND LOGO 02<br>To be added</span></div>
            <div class="sports-brand-placeholder"><span>SPORTS BRAND LOGO 03<br>To be added</span></div>
            <div class="sports-brand-placeholder"><span>SPORTS BRAND LOGO 04<br>To be added</span></div>
          </div>

          <p class="brand-registration-closing">Whether you are looking for a sports nutrition brand, planning to source bulk powders, or expanding into vitamins and health-oriented products, NIAZ NET can help you explore suitable partners and coordinate the next steps.</p>

          <div class="sports-nutrition-actions">
            <a class="btn" href="mailto:info@niaznet.net?subject=Sports%20Nutrition%20Brands%20and%20Bulk%20Supply">LET’S DISCUSS YOUR REQUIREMENTS →</a>
            <a class="btn btn-outline" href="${homePath}#services">← BACK TO ALL SERVICES</a>
          </div>
          <p class="brand-registration-footnote">Brand representation, product supply, market access, and any required registration remain subject to the relevant brand owner, supplier, and regulatory authorities.</p>
        </div>
      </section>`;
    } else if (requestedService === 'infant-formula') {
      main.innerHTML = `
      <section class="hero brand-registration-page infant-formula-page" id="home">
        <div class="container hero-inner">
          <div class="hero-copy">
            <div class="eyebrow">NIAZ NET · INFANT FORMULA &amp; BABY NUTRITION</div>
            <h1>Build Better Beginnings. <span>Source with Confidence.</span></h1>
            <p>From leading international infant-formula brands to complete manufacturing-line solutions and carefully specified ingredients, NIAZ NET helps connect your project with qualified global partners.</p>
            <div class="hero-actions service-page-actions">
              <a class="btn" href="${homePath}#services" aria-label="${accessibilityLabels.backToServices}">← BACK TO ALL SERVICES</a>
              <a class="btn btn-outline" href="mailto:info@niaznet.net?subject=Business%20Inquiry">${contactTeamLabel}</a>
            </div>
          </div>
          <div class="hero-showcase" aria-label="${accessibilityLabels.infantSlideshow}">
            <div class="showcase-image active"><img src="/images/04-infant-formula.png" alt="${accessibilityLabels.infantNutrition}" onerror="this.closest('.showcase-image').classList.add('image-missing')"></div>
            <div class="showcase-image"><img src="/images/Infant%2001.png" alt="${accessibilityLabels.infantShowcase} 1" loading="lazy" decoding="async" onerror="this.closest('.showcase-image').classList.add('image-missing')"></div>
            <div class="showcase-image"><img src="/images/Infant%2002.png" alt="${accessibilityLabels.infantShowcase} 2" loading="lazy" decoding="async" onerror="this.closest('.showcase-image').classList.add('image-missing')"></div>
            <div class="showcase-image"><img src="/images/Infant%2003.png" alt="${accessibilityLabels.infantShowcase} 3" loading="lazy" decoding="async" onerror="this.closest('.showcase-image').classList.add('image-missing')"></div>
          </div>
        </div>
      </section>
      <section class="container section brand-registration-details" style="padding-top:24px;max-width:1120px">
        <div class="panel brand-registration-copy infant-formula-copy" style="padding:clamp(24px,4vw,46px);font-size:15px;line-height:1.85;color:var(--muted)">
          <h2 class="brand-registration-kicker">GLOBAL INFANT NUTRITION. TECHNICAL KNOW-HOW. TRUSTED SOURCING.</h2>
          <h3 class="brand-registration-subtitle">A stronger foundation for your infant-nutrition business</h3>
          <p class="brand-registration-intro">NIAZ NET supports companies developing or expanding in infant nutrition by coordinating access to established international manufacturers, production technology, and specialist ingredients. We bring commercial opportunities and technical requirements together, helping your team assess the right route from brand partnership to manufacturing and supply.</p>

          <div class="infant-service-block">
            <h3>Leading European, American &amp; Canadian infant-formula brands</h3>
            <p>We help identify high-quality, internationally established infant-formula brands and facilitate discussions with European, American, and Canadian brand owners. Where commercially available, our support can include exploring exclusive agency or distribution agreements, defining target territories, and coordinating the steps needed to evaluate a formal representation partnership. All exclusivity and agency arrangements require approval from the brand owner and agreement on territory, regulatory pathway, and commercial terms.</p>
          </div>

          <div class="infant-service-block">
            <h3>Infant-formula production lines — from concept to equipment sourcing</h3>
            <p>We coordinate project planning and sourcing for two principal manufacturing approaches: <strong>dry-blending production</strong>, using qualified powdered ingredients and controlled blending/packing processes; and a <strong>fresh-milk wet process</strong>, where milk is processed, standardized and concentrated before spray drying and downstream blending or packing. The appropriate process depends on the intended product range, capacity, technical specification, utilities, and investment plan.</p>
            <p style="margin-top:10px">We can help prepare a preliminary production-line concept, identify suitable equipment suppliers in qualified manufacturing countries, and coordinate technical and commercial evaluation. Equipment and facility requirements can be assessed against the applicable GMP framework and relevant FDA requirements for the intended market. Certification, registration, and regulatory acceptance are not automatic and must be confirmed for the specific facility, equipment, product, and jurisdiction by the competent authorities.</p>
          </div>

          <div class="infant-service-block">
            <h3>Specialist ingredients &amp; oxidation-sensitive nutrients</h3>
            <p>We help source infant-formula ingredients and supporting materials from advanced international supply markets, subject to supplier qualification, specification, availability, and destination-market requirements. This can include <strong>DHA and ARA oils</strong>, other specified long-chain polyunsaturated fatty acids, and oxidation-sensitive micronutrients such as <strong>vitamins A, D3, E and K, vitamin C (ascorbic acid), beta-carotene and lutein</strong>. Product form, purity, stability data, packaging, storage conditions, and supporting quality documentation can be reviewed against the project specification.</p>
          </div>

          <p class="infant-disclaimer">Infant nutrition is a highly regulated category. Brand representation, ingredient supply, production-line design, certifications, and product-market access are subject to supplier and brand-owner approval, technical qualification, applicable laws, and acceptance by the relevant regulatory authorities.</p>

          <h3 class="brand-registration-categories-title">Selected brands, technology &amp; supply experience</h3>
          <p>Four spaces are reserved for infant-nutrition brands or selected project references. We will add the logos or approved references after you confirm which brands and projects should be displayed.</p>
          <div class="sports-brand-grid infant-brand-grid" aria-label="${accessibilityLabels.reservedInfantBrands}">
            <div class="sports-brand-placeholder"><span>BRAND / PROJECT 01<br>To be added</span></div>
            <div class="sports-brand-placeholder"><span>BRAND / PROJECT 02<br>To be added</span></div>
            <div class="sports-brand-placeholder"><span>BRAND / PROJECT 03<br>To be added</span></div>
            <div class="sports-brand-placeholder"><span>BRAND / PROJECT 04<br>To be added</span></div>
          </div>

          <p class="brand-registration-closing">Whether you are seeking a leading international brand, planning a new infant-formula facility, or sourcing specialist ingredients, NIAZ NET can help you connect the commercial, technical, and supply-chain discussions needed to assess your next step.</p>

          <div class="sports-nutrition-actions">
            <a class="btn" href="mailto:info@niaznet.net?subject=Infant%20Formula%20Brands%2C%20Production%20Lines%20and%20Ingredients">DISCUSS YOUR INFANT-NUTRITION PROJECT →</a>
            <a class="btn btn-outline" href="${homePath}#services">← BACK TO ALL SERVICES</a>
          </div>
          <p class="brand-registration-footnote">Any brand, ingredient, equipment, or production opportunity is subject to technical evaluation, supplier qualification, commercial agreement, and applicable regulatory requirements.</p>
        </div>
      </section>`;
    } else {
      const serviceSlideshowImages = {
        'cosmoderma': ['06 -Luxury Aesthetic Medicine Production Banner.png', '16 -Cosmoderma Aesthetic Manufacturing Banner.png'],
        'medical-devices': ['08 -all 2 .png', '02-all-global-trade.png', '00 -Global Products, Global Opportunities.png'],
        'cbd-products': ['05 -CBD Isolate_ Pure Pharmaceutical Grade (2).png', '15-CBD Isolate_ Pure Pharmaceutical Grade (1).png'],
        'import-export': ['02-all-global-trade.png', '00 -Global Products, Global Opportunities.png', '10-Global Brand, Ingredients, and Export Solutions.png'],
        'exclusive-agency': ['01-brand-partnerships.png', '11-brand-acquisition-registration.png', '10-Global Brand, Ingredients, and Export Solutions.png'],
        'business-development': ['00 -Global Products, Global Opportunities.png', '02-all-global-trade.png', '10-Global Brand, Ingredients, and Export Solutions.png'],
        'chamber-of-commerce': ['02-all-global-trade.png', '00 -Global Products, Global Opportunities.png', '10-Global Brand, Ingredients, and Export Solutions.png'],
        'market-entry': ['00 -Global Products, Global Opportunities.png', '10-Global Brand, Ingredients, and Export Solutions.png', '02-all-global-trade.png'],
        'licensing-partnerships': ['01-brand-partnerships.png', '10-Global Brand, Ingredients, and Export Solutions.png', '11-brand-acquisition-registration.png'],
        'pharmaceutical-products': ['14-api-pharmaceutical-ingredients.png', '08 -all 2 .png', '10-Global Brand, Ingredients, and Export Solutions.png'],
        'product-registration': ['11-brand-acquisition-registration.png', '01-brand-partnerships.png', '10-Global Brand, Ingredients, and Export Solutions.png'],
        'regulatory-affairs': ['14-api-pharmaceutical-ingredients.png', '11-brand-acquisition-registration.png', '02-all-global-trade.png'],
        'contract-manufacturing': ['06 -Luxury Aesthetic Medicine Production Banner.png', '14-api-pharmaceutical-ingredients.png', '17 -Premium Pet Food Production Showcase-2.png'],
        'technology-transfer': ['06 -Luxury Aesthetic Medicine Production Banner.png', '14-api-pharmaceutical-ingredients.png', '08 -all 2 .png'],
        'international-business-development': ['00 -Global Products, Global Opportunities.png', '02-all-global-trade.png', '10-Global Brand, Ingredients, and Export Solutions.png'],
        'supply-chain-solutions': ['02-all-global-trade.png', '00 -Global Products, Global Opportunities.png', '17 -Premium Pet Food Production Showcase-2.png'],
        'private-label': ['01-brand-partnerships.png', '08 -all 2 .png', '10-Global Brand, Ingredients, and Export Solutions.png'],
        'pet-food': ['07 -Premium Pet Food_ From Nature to Bowl-1.png', '17 -Premium Pet Food Production Showcase-2.png'],
        'nutraceuticals': ['03-sports-nutrition.png', '09-performance-nutrition.png', '14-api-pharmaceutical-ingredients.png']
      };
      const slideImages = serviceSlideshowImages[requestedService] || ['00 -Global Products, Global Opportunities.png', '02-all-global-trade.png', '10-Global Brand, Ingredients, and Export Solutions.png'];
      const slideshowMarkup = `<div class="hero-showcase" aria-label="${selectedService.name} — ${accessibilityLabels.serviceSlideshow}">${slideImages.map((image, index) => `<div class="showcase-image${index === 0 ? ' active' : ''}"><img src="/images/${image}" alt="${selectedService.name} — ${accessibilityLabels.serviceVisual} ${index + 1}" ${index === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} onerror="this.closest('.showcase-image').classList.add('image-missing')"></div>`).join('')}</div>`;
      main.innerHTML = `
      <section class="hero" id="home" style="min-height:300px;padding-top:120px">
        <div class="container hero-inner" style="grid-template-columns:1fr">
          <div class="hero-copy"><div class="eyebrow">NIAZ NET · OUR SERVICES</div><h1 class="${requestedService === 'contract-manufacturing' ? 'fcm-cmo-title' : ''}">${requestedService === 'contract-manufacturing' ? '<span>FCM</span><span>CMO</span><span>Product Coordination</span>' : selectedService.name}</h1><p>${selectedService.paragraphs[0]}</p><div class="hero-actions"><a class="btn" href="${homePath}#services" aria-label="${accessibilityLabels.backToServices}">← BACK TO ALL SERVICES</a><a class="btn btn-outline" href="mailto:info@niaznet.net?subject=${encodeURIComponent('Inquiry: ' + selectedService.name)}">${contactTeamLabel}</a></div></div>
          ${slideshowMarkup}
        </div>
      </section>
      <section class="container section" style="padding-top:38px;max-width:900px">
        <h2 class="section-title">${selectedService.name}</h2>
        <div class="panel" style="padding:clamp(22px,4vw,42px);font-size:15px;line-height:1.9;color:var(--muted)">
          <p>${selectedService.paragraphs[0]}</p><p>${selectedService.paragraphs[1]}</p>
          ${requestedService === 'import-export' ? `<h3 style="margin:30px 0 14px;color:var(--navy)">Explore African Market Opportunities</h3><p>Dedicated market pages for commercial enquiries in selected African markets.</p><div class="project-grid" aria-label="${accessibilityLabels.africanMarkets}"><a class="project-card" href="south-africa-market.html"><span class="project-symbol">🌍</span><h3>South Africa Market</h3><p>Pharmaceutical products, APIs, medical devices and distribution partnerships.</p></a><a class="project-card" href="kenya-market.html"><span class="project-symbol">🌍</span><h3>Kenya Market</h3><p>Medicines, health products, medical devices, nutrition and distribution enquiries.</p></a><a class="project-card" href="cote-divoire-market.html"><span class="project-symbol">🌍</span><h3>Côte d’Ivoire Market</h3><p>Marché pharmaceutique, principes actifs, dispositifs médicaux et partenariats commerciaux.</p></a></div>` : ''}
          <a class="btn" href="mailto:info@niaznet.net?subject=${encodeURIComponent('Inquiry: ' + selectedService.name)}">DISCUSS THIS SERVICE →</a>
        </div>
      </section>`;
    }
    if (requestedService === 'contract-manufacturing') {
      const downloadStyle=document.createElement('link');downloadStyle.rel='stylesheet';downloadStyle.href='/assets/css/fcm-cmo-downloads.css';document.head.appendChild(downloadStyle);
      const downloadSection=document.createElement('section');downloadSection.className='container section fcm-downloads';downloadSection.setAttribute('data-fcm-downloads','');downloadSection.setAttribute('data-fcm-ready','false');downloadSection.innerHTML=`
        <div class="fcm-downloads-head"><span class="fcm-downloads-kicker">FCM &amp; CMO · DOCUMENTS</span><h2 data-fcm-heading>Download technical enquiry forms</h2><p data-fcm-intro>Choose the product category to download the relevant contract manufacturing questionnaire.</p></div>
        <div class="fcm-download-grid">
          <article class="fcm-download-card" data-fcm-card="solid"><div class="fcm-download-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v5h5M10 12h5M10 16h5"/></svg></div><h3 data-fcm-title>Solid dosage forms</h3><p data-fcm-desc>Tablets and capsules, manufacturing process, equipment, packaging and testing requirements.</p><a class="fcm-download-link" data-fcm-link href="/downloads/fcm-cmo/solid-es.rtf" download><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M5 20h14"/></svg><span data-fcm-button-label>Download form</span></a></article>
          <article class="fcm-download-card" data-fcm-card="nonsterile"><div class="fcm-download-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 3h6M10 3v5l-4 7a4 4 0 0 0 3.5 6h5a4 4 0 0 0 3.5-6l-4-7V3"/></svg></div><h3 data-fcm-title>Non-sterile liquids</h3><p data-fcm-desc>Solutions, syrups and drops, raw materials, storage, container and packaging specifications.</p><a class="fcm-download-link" data-fcm-link href="/downloads/fcm-cmo/nonsterile-es.rtf" download><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M5 20h14"/></svg><span data-fcm-button-label>Download form</span></a></article>
          <article class="fcm-download-card" data-fcm-card="sterile"><div class="fcm-download-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 3h6v3l-1 1v11a3 3 0 0 1-6 0V7L7 6V3z"/></svg></div><h3 data-fcm-title>Sterile liquids (injectables)</h3><p data-fcm-desc>Aseptic or terminal sterilization, ampoules and vials, storage, packaging and testing.</p><a class="fcm-download-link" data-fcm-link href="/downloads/fcm-cmo/sterile-es.rtf" download><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M5 20h14"/></svg><span data-fcm-button-label>Download form</span></a></article>
        </div>`;
      main.appendChild(downloadSection);
      const downloadScript=document.createElement('script');downloadScript.src='/assets/js/fcm-cmo-downloads.js';document.body.appendChild(downloadScript);
    }
    document.querySelectorAll('.site-header a[href="#home"], .site-header a[href="#services"], .site-header a[href="#contact"]').forEach(link => {
      if (link.getAttribute('href') === '#home') link.href = 'index.html#home';
      if (link.getAttribute('href') === '#services') link.href = 'index.html#services';
      if (link.getAttribute('href') === '#contact') link.href = 'index.html#contact';
    });
  }
}

