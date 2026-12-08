import {
  EconomicCycleId,
  ExecutiveDef,
  FactoryTierDef,
  HeadquartersTierDef,
  MarketStockState,
  MobileAppTierDef,
  PhysicalStoreDef,
  ResearchProjectDef,
} from '../types/game';

export const PHYSICAL_STORES: PhysicalStoreDef[] = [
  {
    id: 'store_lisboa',
    city: 'Lisboa',
    country: 'Portugal',
    district: 'Chiado · Rua Garrett',
    description:
      'Montra emblemática no centro histórico com recolha Click & Collect e showroom tecnológico.',
    openCost: 14500,
    dailyRent: 145,
    baseDailyRevenue: 680,
    brandBonus: 6,
    minCompanyLevel: 3,
  },
  {
    id: 'store_porto',
    city: 'Porto',
    country: 'Portugal',
    district: 'Rua de Santa Catarina',
    description:
      'Loja de grande fluxo pedonal focada em demonstrações ao vivo e devoluções instantâneas.',
    openCost: 12000,
    dailyRent: 120,
    baseDailyRevenue: 590,
    brandBonus: 5,
    minCompanyLevel: 3,
  },
  {
    id: 'store_madrid',
    city: 'Madrid',
    country: 'Espanha',
    district: 'Gran Vía',
    description:
      'Flagship ibérica de dois pisos com zona dedicada a mobilidade elétrica e entregas no próprio dia.',
    openCost: 34000,
    dailyRent: 280,
    baseDailyRevenue: 1450,
    brandBonus: 9,
    minCompanyLevel: 5,
  },
  {
    id: 'store_paris',
    city: 'Paris',
    country: 'França',
    district: 'Le Marais / Champs-Élysées',
    description:
      'Boutique premium europeia com elevado ticket médio e prestígio internacional imediato.',
    openCost: 58000,
    dailyRent: 420,
    baseDailyRevenue: 2350,
    brandBonus: 12,
    minCompanyLevel: 6,
  },
  {
    id: 'store_berlim',
    city: 'Berlim',
    country: 'Alemanha',
    district: 'Kurfürstendamm',
    description:
      'Centro experiencial de tecnologia, energia limpa e testes de veículos elétricos.',
    openCost: 72000,
    dailyRent: 490,
    baseDailyRevenue: 2900,
    brandBonus: 14,
    minCompanyLevel: 7,
  },
];

export const PHYSICAL_STORE_LEVEL_LABELS: Record<number, string> = {
  1: 'Pop-Up Store',
  2: 'Concept Store',
  3: 'Flagship Store',
};

export const MOBILE_APP_TIERS: MobileAppTierDef[] = [
  {
    level: 1,
    name: 'App Nativa iOS & Android',
    description:
      'Aplicação oficial na App Store e Google Play com compras rápidas e rastreio de encomendas.',
    cost: 6500,
    dailyUpkeep: 25,
    organicVisitsBonus: 160,
    conversionBonus: 0.08,
    minCompanyLevel: 2,
  },
  {
    level: 2,
    name: 'App Pro · Push & Checkout 1-Clique',
    description:
      'Notificações personalizadas de promoções, carteira digital e pagamentos instantâneos.',
    cost: 19500,
    dailyUpkeep: 55,
    organicVisitsBonus: 420,
    conversionBonus: 0.16,
    minCompanyLevel: 4,
  },
  {
    level: 3,
    name: 'Super-App Ecossistema Omnicanal',
    description:
      'Realidade aumentada para testar produtos em casa, fidelização integrada e recomendações inteligentes.',
    cost: 52000,
    dailyUpkeep: 110,
    organicVisitsBonus: 980,
    conversionBonus: 0.28,
    minCompanyLevel: 6,
  },
];

export const VIP_CLUB_SETUP_COST = 4500;
export const VIP_FEE_OPTIONS = [4.99, 7.99, 11.99];

export const FACTORY_TIERS: FactoryTierDef[] = [
  {
    level: 1,
    name: 'Oficina de Montagem Própria',
    description:
      'Linha semi-automatizada que reduz custos de compra/fabrico em 8% e produz 6 unidades/dia grátis.',
    cost: 18000,
    dailyUpkeep: 95,
    costDiscount: 0.08,
    dailyAutoUnits: 6,
    minCompanyLevel: 3,
  },
  {
    level: 2,
    name: 'Fábrica Inteligente Robotizada',
    description:
      'Braços robóticos 24/7 que cortam custos em 15% e fabricam 16 unidades/dia diretamente para o armazém.',
    cost: 55000,
    dailyUpkeep: 210,
    costDiscount: 0.15,
    dailyAutoUnits: 16,
    minCompanyLevel: 5,
  },
  {
    level: 3,
    name: 'Gigafábrica Europeia Verde',
    description:
      'Produção vertical a energia solar com -24% no custo base e 35 unidades produzidas por dia.',
    cost: 145000,
    dailyUpkeep: 420,
    costDiscount: 0.24,
    dailyAutoUnits: 35,
    minCompanyLevel: 7,
  },
];

export const RESEARCH_PROJECTS: ResearchProjectDef[] = [
  {
    id: 'rd_packaging_zero',
    name: 'Embalagem Carbono Zero',
    description:
      'Materiais biodegradáveis ultrarresistentes que reduzem danos no transporte e atraem clientes eco.',
    cost: 7500,
    durationDays: 6,
    effectLabel: '-1,2% devoluções · +8% procura global',
    minFactoryLevel: 1,
    returnReductionBonus: 0.012,
    demandBonus: 0.08,
  },
  {
    id: 'rd_drone_logistics',
    name: 'Expedição Autónoma por Drones',
    description:
      'Micro-drones urbanos acoplados ao armazém para entregas ultrarrápidas na última milha.',
    cost: 16000,
    durationDays: 9,
    effectLabel: '+35% capacidade de expedição diária',
    minFactoryLevel: 1,
    dispatchBonusPercent: 0.35,
  },
  {
    id: 'rd_ar_glasses',
    name: 'Protótipo Óculos AR Vision X',
    description:
      'Pesquisa ótica proprietária que desbloqueia a venda exclusiva dos Óculos AR Appel Vision X.',
    cost: 28000,
    durationDays: 12,
    effectLabel: 'Desbloqueia produto lendário: Óculos AR Appel Vision X',
    minFactoryLevel: 2,
    demandBonus: 0.06,
    unlocksProduct: {
      id: 'prod_rd_ar_vision',
      name: 'Óculos AR Appel Vision X',
      category: 'eletronica',
      description:
        'Computação espacial 8K com controlo ocular, desenvolvido no teu laboratório de I&D.',
      supplierPrice: 920,
      suggestedPrice: 2190,
      slotSize: 2,
      baseDemand: 0.95,
      quality: 5.0,
      unlockLevel: 1,
      isPrivateLabel: true,
      iconKey: 'watch',
    },
  },
  {
    id: 'rd_solid_battery',
    name: 'Baterias de Estado Sólido 1000km',
    description:
      'Células de nova geração que baixam custos de fabrico em 7% e aumentam procura em toda a loja.',
    cost: 42000,
    durationDays: 14,
    effectLabel: '-7% custo fornecedores · +14% procura global',
    minFactoryLevel: 2,
    costDiscountBonus: 0.07,
    demandBonus: 0.14,
  },
  {
    id: 'rd_autonomous_ev',
    name: 'Condução Autónoma Nível 4 (CyberNova)',
    description:
      'O pináculo da engenharia: desbloqueia o super-elétrico autónomo Teslo CyberNova de margem milionária.',
    cost: 85000,
    durationDays: 18,
    effectLabel: 'Desbloqueia hiper-produto: Teslo CyberNova Autónomo',
    minFactoryLevel: 3,
    demandBonus: 0.12,
    unlocksProduct: {
      id: 'prod_rd_cybernova',
      name: 'Teslo CyberNova Autónomo',
      category: 'mobilidade',
      description:
        'SUV elétrico autónomo Nível 4 com 1.100 km de autonomia e piloto automático total.',
      supplierPrice: 18500,
      suggestedPrice: 36900,
      slotSize: 18,
      baseDemand: 0.55,
      quality: 5.0,
      unlockLevel: 1,
      isPrivateLabel: true,
      iconKey: 'car',
    },
  },
];

export const HEADQUARTERS_TIERS: HeadquartersTierDef[] = [
  {
    level: 1,
    name: 'Escritório Executivo',
    description: 'Sede própria em parque empresarial com sala de administração. Até 1 Diretor C-Level.',
    cost: 12000,
    dailyUpkeep: 65,
    maxExecutives: 1,
    valuationBonus: 18000,
    minCompanyLevel: 3,
  },
  {
    level: 2,
    name: 'Piso Corporativo Panorâmico',
    description: 'Sede regional com equipas dedicadas de finanças, marketing e tecnologia. Até 2 Diretores.',
    cost: 38000,
    dailyUpkeep: 145,
    maxExecutives: 2,
    valuationBonus: 55000,
    minCompanyLevel: 5,
  },
  {
    level: 3,
    name: 'Torre Corporativa & Campus Tech',
    description: 'Sede europeia icónica com auditório e centro de inovação. Desbloqueia os 4 Diretores C-Level.',
    cost: 110000,
    dailyUpkeep: 290,
    maxExecutives: 4,
    valuationBonus: 165000,
    minCompanyLevel: 7,
  },
];

export const EXECUTIVES: ExecutiveDef[] = [
  {
    id: 'cfo',
    title: 'CFO · Diretora Financeira',
    name: 'Dra. Beatriz Monteiro',
    description:
      'Otimiza a estrutura fiscal legalmente reduzindo o IRC de 18% para 14% e aumenta a valorização perante investidores.',
    hireCost: 9500,
    monthlySalary: 4200,
    effectLabel: 'IRC reduzido para 14% · +10% valorização',
    minHqLevel: 1,
  },
  {
    id: 'cmo',
    title: 'CMO · Diretor de Marketing',
    name: 'Tiago Vasconcelos',
    description:
      'Multiplica o retorno das campanhas publicitárias e acelera o crescimento de membros do Clube VIP.',
    hireCost: 11000,
    monthlySalary: 4500,
    effectLabel: '+35% tráfego em campanhas · +50% crescimento VIP',
    minHqLevel: 1,
  },
  {
    id: 'coo',
    title: 'COO · Diretora de Operações',
    name: 'Eng.ª Sofia Albergaria',
    description:
      'Reorganiza toda a cadeia logística, disparando a capacidade diária de expedição e reduzindo atrasos.',
    hireCost: 12500,
    monthlySalary: 4800,
    effectLabel: '+50% capacidade de expedição · -1% devoluções',
    minHqLevel: 2,
  },
  {
    id: 'cto',
    title: 'CTO · Diretor de Tecnologia',
    name: 'Dr. Henrique Duarte',
    description:
      'Impulsiona a taxa de conversão digital da loja e acelera projetos de Investigação & Desenvolvimento.',
    hireCost: 15000,
    monthlySalary: 5200,
    effectLabel: '+15% conversão online · -25% tempo de I&D',
    minHqLevel: 3,
  },
];

export const INITIAL_MARKET_STOCKS: MarketStockState[] = [
  {
    ticker: 'IBRL',
    name: 'IberLogística Cargo SA',
    sector: 'Transportes & Portos',
    price: 42.5,
    prevPrice: 42.5,
    volatility: 0.045,
    sharesOwned: 0,
    avgBuyPrice: 0,
    history: [40.2, 41.0, 41.8, 42.1, 42.5],
  },
  {
    ticker: 'VOLT',
    name: 'VoltGrid Energia Verde',
    sector: 'Baterias & Mobilidade',
    price: 78.0,
    prevPrice: 78.0,
    volatility: 0.065,
    sharesOwned: 0,
    avgBuyPrice: 0,
    history: [72.0, 74.5, 76.2, 77.1, 78.0],
  },
  {
    ticker: 'CLDX',
    name: 'CloudIx Data Centers',
    sector: 'Infraestrutura Cloud',
    price: 124.0,
    prevPrice: 124.0,
    volatility: 0.055,
    sharesOwned: 0,
    avgBuyPrice: 0,
    history: [118.0, 120.5, 119.2, 122.4, 124.0],
  },
  {
    ticker: 'CHIP',
    name: 'LusoSilicon Microchips',
    sector: 'Semicondutores',
    price: 196.0,
    prevPrice: 196.0,
    volatility: 0.08,
    sharesOwned: 0,
    avgBuyPrice: 0,
    history: [182.0, 189.0, 191.5, 193.0, 196.0],
  },
];

export const ECONOMIC_CYCLES: Record<
  EconomicCycleId,
  {
    name: string;
    description: string;
    demandMultiplier: number;
    supplierCostMultiplier: number;
    stockMarketBias: number;
  }
> = {
  estavel: {
    name: 'Economia Estável',
    description: 'Consumo equilibrado, inflação controlada e cadeias de abastecimento normais.',
    demandMultiplier: 1.0,
    supplierCostMultiplier: 1.0,
    stockMarketBias: 0.002,
  },
  expansao: {
    name: 'Expansão Económica',
    description: 'Confiança dos consumidores em alta e aumento do poder de compra na Europa.',
    demandMultiplier: 1.16,
    supplierCostMultiplier: 1.02,
    stockMarketBias: 0.009,
  },
  boom_tech: {
    name: 'Boom Tecnológico & Verde',
    description: 'Forte procura por tecnologia, mobilidade elétrica e compras digitais.',
    demandMultiplier: 1.25,
    supplierCostMultiplier: 1.04,
    stockMarketBias: 0.014,
  },
  inflacao: {
    name: 'Pressão Inflacionária',
    description: 'Custos de fornecedores e matérias-primas sobem temporariamente (+10%).',
    demandMultiplier: 0.94,
    supplierCostMultiplier: 1.1,
    stockMarketBias: -0.004,
  },
  recessao: {
    name: 'Arrefecimento Económico',
    description: 'Consumidores mais cautelosos nas compras, mas fornecedores baixam preços (-8%).',
    demandMultiplier: 0.85,
    supplierCostMultiplier: 0.92,
    stockMarketBias: -0.009,
  },
};

export const B2B_CLIENTS = [
  { name: 'Grupo Lusitania Energia', sector: 'Energia & Frotas' },
  { name: 'TechHub Lisboa Campus', sector: 'Tecnologia Empresarial' },
  { name: 'Hotéis Atlântico Collection', sector: 'Hotelaria & Turismo' },
  { name: 'Universidade Nova Inovação', sector: 'Ensino Superior' },
  { name: 'Banco Ibérico Corporate', sector: 'Serviços Financeiros' },
  { name: 'AeroPorto Express Logistics', sector: 'Aviação & Mobilidade' },
  { name: 'MediaCorp Estúdios TV', sector: 'Comunicação Social' },
];

export const IPO_MIN_VALUATION = 120000;
export const IPO_MIN_COMPANY_LEVEL = 4;
