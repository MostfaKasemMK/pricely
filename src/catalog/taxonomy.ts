import type { IconName } from '../ui/icons'

export type PricingModel =
  | 'hourly'
  | 'daily'
  | 'fixed'
  | 'unit'
  | 'quantity'
  | 'area'
  | 'session'
  | 'retainer'
  | 'cost_plus'
  | 'custom'

export type QuestionSetId = 'creative' | 'tech' | 'production' | 'engineering' | 'consulting'

export interface LocalizedText {
  en: string
  ar: string
}

export interface CategoryNode {
  id: string
  name: LocalizedText
  description: LocalizedText
  icon: IconName
  enabled: boolean
  custom?: boolean
}

export interface ServiceNode {
  id: string
  categoryId: string
  name: LocalizedText
  synonyms: string[]
  models: PricingModel[]
  defaultModel: PricingModel
  questionSet: QuestionSetId
  unit?: LocalizedText
  baseHours: number
  hoursPerUnit: number
  enabled: boolean
  custom?: boolean
}

const svc = (
  id: string,
  categoryId: string,
  en: string,
  ar: string,
  synonyms: string[],
  models: PricingModel[],
  defaultModel: PricingModel,
  questionSet: QuestionSetId,
  baseHours = 8,
  hoursPerUnit = 1,
  unit?: LocalizedText,
): ServiceNode => ({ id, categoryId, name: { en, ar }, synonyms, models, defaultModel, questionSet, baseHours, hoursPerUnit, unit, enabled: true })

export const SEED_CATEGORIES: CategoryNode[] = [
  {
    id: 'creative',
    name: { en: 'Advertising & Creative', ar: 'الإعلان والإبداع' },
    description: { en: 'Design, content, campaigns and production', ar: 'تصميم ومحتوى وحملات وإنتاج' },
    icon: 'spark',
    enabled: true,
  },
  {
    id: 'tech',
    name: { en: 'Technology & Digital', ar: 'التقنية والرقمي' },
    description: { en: 'Web, apps, systems, data and support', ar: 'ويب وتطبيقات وأنظمة وبيانات ودعم' },
    icon: 'chart',
    enabled: true,
  },
  {
    id: 'engineering',
    name: { en: 'Engineering & Technical', ar: 'الهندسة والخدمات الفنية' },
    description: { en: 'Architecture, drawings, studies and supervision', ar: 'معمارية ورسومات ودراسات وإشراف' },
    icon: 'shield',
    enabled: true,
  },
  {
    id: 'production',
    name: { en: 'Workshops & Manufacturing', ar: 'الورش والتصنيع' },
    description: { en: 'Fabrication, repair, assembly and finishing', ar: 'تصنيع وإصلاح وتجميع وتشطيب' },
    icon: 'money',
    enabled: true,
  },
  {
    id: 'consulting',
    name: { en: 'Consulting & Training', ar: 'الاستشارات والتدريب' },
    description: { en: 'Advisory, studies, coaching and training', ar: 'استشارات ودراسات وتدريب وكوتشينج' },
    icon: 'info',
    enabled: true,
  },
]

export const SEED_SERVICES: ServiceNode[] = [
  // ---------- Advertising & Creative ----------
  svc('graphic-design', 'creative', 'Graphic design', 'تصميم جرافيك', ['design', 'graphic', 'تصميم'], ['hourly', 'fixed'], 'fixed', 'creative', 8, 1.5, { en: 'design', ar: 'تصميم' }),
  svc('branding', 'creative', 'Branding & identity', 'هوية بصرية', ['brand', 'identity', 'هوية', 'براند'], ['fixed'], 'fixed', 'creative', 30, 2, { en: 'brand asset', ar: 'أصل هوية' }),
  svc('logo', 'creative', 'Logo design', 'تصميم لوجو', ['logo', 'شعار', 'لوجو'], ['fixed', 'hourly'], 'fixed', 'creative', 10, 2, { en: 'concept', ar: 'مقترح' }),
  svc('social-design', 'creative', 'Social media design', 'تصميم سوشيال ميديا', ['social', 'post', 'سوشيال', 'بوست'], ['unit', 'quantity', 'retainer'], 'unit', 'creative', 4, 0.75, { en: 'post', ar: 'بوست' }),
  svc('social-management', 'creative', 'Social media management', 'إدارة سوشيال ميديا', ['community', 'إدارة صفحات'], ['retainer'], 'retainer', 'creative', 30, 1, { en: 'month', ar: 'شهر' }),
  svc('campaigns', 'creative', 'Advertising campaigns', 'حملات إعلانية', ['campaign', 'حملة', 'إعلان'], ['fixed'], 'fixed', 'creative', 24, 3, { en: 'deliverable', ar: 'مخرج' }),
  svc('copywriting', 'creative', 'Copywriting', 'كتابة إعلانية', ['copy', 'نصوص', 'كتابة'], ['unit', 'fixed', 'hourly'], 'unit', 'creative', 3, 0.75, { en: 'piece', ar: 'نص' }),
  svc('content-creation', 'creative', 'Content creation', 'إنشاء محتوى', ['content', 'محتوى'], ['unit', 'retainer'], 'unit', 'creative', 4, 1, { en: 'piece', ar: 'قطعة' }),
  svc('photography', 'creative', 'Photography', 'تصوير فوتوغرافي', ['photo', 'تصوير'], ['session', 'daily'], 'session', 'creative', 6, 0.5, { en: 'photo', ar: 'صورة' }),
  svc('videography', 'creative', 'Videography', 'تصوير فيديو', ['video', 'فيديو'], ['daily', 'fixed'], 'daily', 'creative', 8, 1, { en: 'day', ar: 'يوم' }),
  svc('video-editing', 'creative', 'Video editing', 'مونتاج', ['editing', 'مونتاج'], ['hourly', 'unit'], 'hourly', 'creative', 6, 1.5, { en: 'minute', ar: 'دقيقة' }),
  svc('motion', 'creative', 'Motion graphics', 'موشن جرافيك', ['motion', 'animation', 'أنيميشن'], ['unit', 'fixed'], 'fixed', 'creative', 8, 1, { en: 'second', ar: 'ثانية' }),
  svc('media-buying', 'creative', 'Media buying', 'شراء مساحات إعلانية', ['media', 'ads', 'إعلانات'], ['retainer', 'custom'], 'retainer', 'creative', 10, 1, { en: 'month', ar: 'شهر' }),
  svc('marketing-strategy', 'creative', 'Marketing strategy', 'استراتيجية تسويق', ['strategy', 'استراتيجية'], ['fixed', 'retainer'], 'fixed', 'creative', 16, 1),
  svc('pr', 'creative', 'Public relations', 'علاقات عامة', ['pr', 'علاقات'], ['retainer', 'fixed'], 'retainer', 'creative', 20, 1, { en: 'month', ar: 'شهر' }),
  svc('printing', 'creative', 'Printing & production', 'طباعة وإنتاج', ['print', 'طباعة'], ['quantity', 'unit', 'cost_plus'], 'quantity', 'production', 2, 0.1, { en: 'unit', ar: 'وحدة' }),
  svc('packaging', 'creative', 'Packaging design', 'تصميم تغليف', ['packaging', 'تغليف'], ['fixed', 'unit'], 'fixed', 'creative', 12, 3, { en: 'SKU', ar: 'منتج' }),
  svc('illustration', 'creative', 'Illustration', 'رسم توضيحي', ['illustration', 'رسم'], ['unit', 'fixed'], 'unit', 'creative', 5, 2, { en: 'illustration', ar: 'رسمة' }),
  svc('creative-direction', 'creative', 'Creative direction', 'إدارة إبداعية', ['direction', 'إدارة فنية'], ['daily', 'retainer'], 'daily', 'creative', 8, 1, { en: 'day', ar: 'يوم' }),

  // ---------- Technology & Digital ----------
  svc('web-development', 'tech', 'Web development', 'تطوير مواقع', ['website', 'web', 'موقع'], ['fixed', 'hourly'], 'fixed', 'tech', 40, 6, { en: 'page', ar: 'صفحة' }),
  svc('mobile-apps', 'tech', 'Mobile app development', 'تطوير تطبيقات موبايل', ['app', 'mobile', 'تطبيق'], ['fixed'], 'fixed', 'tech', 80, 8, { en: 'screen', ar: 'شاشة' }),
  svc('software-development', 'tech', 'Software development', 'تطوير برمجيات', ['software', 'برمجة'], ['fixed', 'hourly', 'retainer'], 'fixed', 'tech', 60, 6, { en: 'module', ar: 'وحدة' }),
  svc('uiux', 'tech', 'UI/UX design', 'تصميم UI/UX', ['ui', 'ux', 'واجهات'], ['fixed', 'unit'], 'fixed', 'tech', 16, 3, { en: 'screen', ar: 'شاشة' }),
  svc('ai-development', 'tech', 'AI development', 'تطوير حلول ذكاء اصطناعي', ['ai', 'ml', 'ذكاء اصطناعي'], ['fixed', 'hourly'], 'fixed', 'tech', 40, 8),
  svc('ai-automation', 'tech', 'AI automation', 'أتمتة بالذكاء الاصطناعي', ['automation', 'أتمتة'], ['fixed', 'retainer'], 'fixed', 'tech', 24, 4, { en: 'workflow', ar: 'سير عمل' }),
  svc('data-analysis', 'tech', 'Data analysis', 'تحليل بيانات', ['data', 'بيانات'], ['hourly', 'fixed'], 'hourly', 'tech', 12, 2, { en: 'report', ar: 'تقرير' }),
  svc('cybersecurity', 'tech', 'Cybersecurity', 'أمن معلومات', ['security', 'أمن'], ['fixed', 'retainer'], 'fixed', 'tech', 24, 4),
  svc('cloud-services', 'tech', 'Cloud services', 'خدمات سحابية', ['cloud', 'سحابة'], ['retainer', 'fixed'], 'retainer', 'tech', 16, 2, { en: 'month', ar: 'شهر' }),
  svc('devops', 'tech', 'DevOps', 'ديف أوبس', ['devops', 'deployment'], ['retainer', 'hourly'], 'retainer', 'tech', 20, 2, { en: 'month', ar: 'شهر' }),
  svc('it-support', 'tech', 'IT support', 'دعم فني', ['support', 'دعم'], ['retainer', 'hourly'], 'retainer', 'tech', 10, 1, { en: 'month', ar: 'شهر' }),
  svc('maintenance-tech', 'tech', 'Technical maintenance', 'صيانة تقنية', ['maintenance', 'صيانة'], ['hourly', 'session'], 'hourly', 'tech', 3, 1, { en: 'visit', ar: 'زيارة' }),
  svc('software-consulting', 'tech', 'Software consulting', 'استشارات برمجية', ['consulting', 'استشارة'], ['session', 'hourly'], 'session', 'consulting', 2, 1, { en: 'session', ar: 'جلسة' }),
  svc('api-integration', 'tech', 'API integration', 'ربط أنظمة', ['api', 'integration', 'ربط'], ['fixed', 'hourly'], 'fixed', 'tech', 16, 4, { en: 'integration', ar: 'ربط' }),
  svc('ecommerce', 'tech', 'E-commerce development', 'تطوير متجر إلكتروني', ['ecommerce', 'shop', 'متجر'], ['fixed', 'retainer'], 'fixed', 'tech', 40, 4, { en: 'product', ar: 'منتج' }),

  // ---------- Engineering & Technical ----------
  svc('architecture', 'engineering', 'Architecture', 'تصميم معماري', ['architecture', 'معماري'], ['area', 'fixed'], 'area', 'engineering', 20, 0.4, { en: 'm²', ar: 'م²' }),
  svc('interior-design', 'engineering', 'Interior design', 'تصميم داخلي', ['interior', 'ديكور'], ['area', 'fixed'], 'area', 'engineering', 16, 0.5, { en: 'm²', ar: 'م²' }),
  svc('civil-engineering', 'engineering', 'Civil engineering', 'هندسة مدنية', ['civil', 'مدني'], ['fixed', 'area'], 'fixed', 'engineering', 40, 0.3, { en: 'm²', ar: 'م²' }),
  svc('electrical-engineering', 'engineering', 'Electrical engineering', 'هندسة كهربائية', ['electrical', 'كهرباء'], ['fixed', 'area'], 'fixed', 'engineering', 24, 0.2, { en: 'point', ar: 'نقطة' }),
  svc('mechanical-engineering', 'engineering', 'Mechanical engineering', 'هندسة ميكانيكية', ['mechanical', 'ميكانيكا'], ['fixed'], 'fixed', 'engineering', 30, 0.3),
  svc('technical-drawings', 'engineering', 'Technical drawings', 'رسومات فنية', ['drawing', 'رسم هندسي'], ['unit', 'area'], 'unit', 'engineering', 6, 1.5, { en: 'sheet', ar: 'لوحة' }),
  svc('3d-modeling', 'engineering', '3D modeling', 'نمذجة ثلاثية الأبعاد', ['3d', 'modeling'], ['unit', 'hourly'], 'unit', 'engineering', 8, 2, { en: 'model', ar: 'موديل' }),
  svc('3d-visualization', 'engineering', '3D visualization', 'إظهار معماري', ['render', 'visualization', 'رندر'], ['unit', 'fixed'], 'unit', 'engineering', 6, 2, { en: 'image', ar: 'صورة' }),
  svc('site-supervision', 'engineering', 'Site supervision', 'إشراف على الموقع', ['supervision', 'إشراف'], ['retainer', 'session'], 'retainer', 'engineering', 20, 1, { en: 'visit', ar: 'زيارة' }),
  svc('technical-inspection', 'engineering', 'Technical inspection', 'فحص فني', ['inspection', 'فحص'], ['session', 'fixed'], 'session', 'engineering', 4, 1, { en: 'inspection', ar: 'فحص' }),
  svc('engineering-studies', 'engineering', 'Engineering studies', 'دراسات هندسية', ['study', 'دراسة'], ['fixed'], 'fixed', 'engineering', 40, 1),
  svc('technical-documentation', 'engineering', 'Technical documentation', 'توثيق فني', ['documentation', 'توثيق'], ['unit', 'fixed'], 'unit', 'engineering', 8, 1, { en: 'document', ar: 'مستند' }),
  svc('project-engineering', 'engineering', 'Project engineering', 'إدارة مشروع هندسي', ['project', 'مشروع'], ['fixed', 'retainer'], 'fixed', 'engineering', 60, 1),
  svc('equipment-consulting', 'engineering', 'Equipment consulting', 'استشارات معدات', ['equipment', 'معدات'], ['session', 'fixed'], 'session', 'consulting', 3, 1),

  // ---------- Workshops & Manufacturing ----------
  svc('carpentry', 'production', 'Carpentry', 'نجارة', ['wood', 'نجارة'], ['quantity', 'cost_plus', 'unit'], 'cost_plus', 'production', 6, 0.5, { en: 'piece', ar: 'قطعة' }),
  svc('furniture', 'production', 'Furniture manufacturing', 'تصنيع أثاث', ['furniture', 'أثاث'], ['unit', 'cost_plus'], 'cost_plus', 'production', 10, 1, { en: 'piece', ar: 'قطعة' }),
  svc('metal-fabrication', 'production', 'Metal fabrication', 'تشكيل معادن', ['metal', 'حدادة'], ['quantity', 'cost_plus'], 'cost_plus', 'production', 6, 0.5, { en: 'piece', ar: 'قطعة' }),
  svc('aluminum-glass', 'production', 'Aluminum & glass', 'ألومنيوم وزجاج', ['aluminum', 'glass', 'ألومنيوم'], ['area', 'quantity'], 'area', 'production', 4, 0.3, { en: 'm²', ar: 'م²' }),
  svc('welding', 'production', 'Welding', 'لحام', ['welding', 'لحام'], ['hourly', 'quantity'], 'hourly', 'production', 3, 0.5, { en: 'joint', ar: 'وصلة' }),
  svc('auto-repair', 'production', 'Automotive repair', 'صيانة سيارات', ['car', 'repair', 'سيارات'], ['hourly', 'fixed'], 'hourly', 'production', 3, 1, { en: 'job', ar: 'عملية' }),
  svc('machinery-maintenance', 'production', 'Machinery maintenance', 'صيانة ماكينات', ['machine', 'ماكينة'], ['hourly', 'fixed'], 'hourly', 'production', 4, 1, { en: 'visit', ar: 'زيارة' }),
  svc('electrical-workshop', 'production', 'Electrical workshop', 'ورشة كهرباء', ['electrical', 'كهرباء'], ['hourly', 'quantity'], 'hourly', 'production', 3, 1, { en: 'job', ar: 'عملية' }),
  svc('manufacturing', 'production', 'Manufacturing', 'تصنيع', ['manufacturing', 'تصنيع'], ['quantity', 'cost_plus'], 'quantity', 'production', 8, 0.4, { en: 'unit', ar: 'وحدة' }),
  svc('custom-fabrication', 'production', 'Custom fabrication', 'تصنيع مخصص', ['fabrication', 'تفصيل'], ['cost_plus', 'fixed'], 'cost_plus', 'production', 8, 1, { en: 'piece', ar: 'قطعة' }),
  svc('assembly', 'production', 'Assembly', 'تجميع', ['assembly', 'تجميع'], ['quantity', 'hourly'], 'quantity', 'production', 4, 0.5, { en: 'unit', ar: 'وحدة' }),
  svc('finishing', 'production', 'Finishing', 'تشطيب', ['finishing', 'تشطيب'], ['area', 'quantity'], 'area', 'production', 4, 0.3, { en: 'm²', ar: 'م²' }),
  svc('decoration', 'production', 'Decoration', 'ديكور وتنفيذ', ['decoration', 'ديكور'], ['area', 'fixed'], 'area', 'production', 6, 0.4, { en: 'm²', ar: 'م²' }),
  svc('repair-services', 'production', 'Repair services', 'خدمات إصلاح', ['repair', 'إصلاح'], ['hourly', 'fixed'], 'hourly', 'production', 2, 1, { en: 'job', ar: 'عملية' }),
  svc('prototyping', 'production', 'Product prototyping', 'نماذج أولية', ['prototype', 'نموذج'], ['unit', 'fixed'], 'unit', 'production', 12, 3, { en: 'prototype', ar: 'نموذج' }),

  // ---------- Consulting & Training ----------
  svc('business-consulting', 'consulting', 'Business consulting', 'استشارات أعمال', ['business', 'أعمال'], ['session', 'retainer'], 'session', 'consulting', 2, 1, { en: 'session', ar: 'جلسة' }),
  svc('financial-consulting', 'consulting', 'Financial consulting', 'استشارات مالية', ['finance', 'مالية'], ['session', 'fixed'], 'session', 'consulting', 2, 1, { en: 'session', ar: 'جلسة' }),
  svc('marketing-consulting', 'consulting', 'Marketing consulting', 'استشارات تسويق', ['marketing', 'تسويق'], ['session', 'retainer'], 'session', 'consulting', 2, 1, { en: 'session', ar: 'جلسة' }),
  svc('technical-consulting', 'consulting', 'Technical consulting', 'استشارات فنية', ['technical', 'فني'], ['session', 'fixed'], 'session', 'consulting', 2, 1, { en: 'session', ar: 'جلسة' }),
  svc('engineering-consulting', 'consulting', 'Engineering consulting', 'استشارات هندسية', ['engineering', 'هندسي'], ['session', 'fixed'], 'session', 'consulting', 3, 1, { en: 'session', ar: 'جلسة' }),
  svc('feasibility', 'consulting', 'Feasibility studies', 'دراسات جدوى', ['feasibility', 'جدوى'], ['fixed'], 'fixed', 'consulting', 40, 1, { en: 'study', ar: 'دراسة' }),
  svc('project-management', 'consulting', 'Project management', 'إدارة مشاريع', ['pm', 'إدارة'], ['retainer', 'fixed'], 'retainer', 'consulting', 40, 1, { en: 'month', ar: 'شهر' }),
  svc('training', 'consulting', 'Training workshops', 'ورش تدريبية', ['training', 'تدريب'], ['session', 'daily'], 'session', 'consulting', 6, 1, { en: 'session', ar: 'جلسة' }),
  svc('coaching', 'consulting', 'Professional coaching', 'كوتشينج مهني', ['coaching', 'كوتش'], ['session'], 'session', 'consulting', 1.5, 1, { en: 'session', ar: 'جلسة' }),
  svc('strategic-planning', 'consulting', 'Strategic planning', 'تخطيط استراتيجي', ['strategy', 'تخطيط'], ['fixed'], 'fixed', 'consulting', 32, 1),
  svc('research', 'consulting', 'Research & analysis', 'بحث وتحليل', ['research', 'بحث'], ['fixed', 'hourly'], 'fixed', 'consulting', 24, 2, { en: 'report', ar: 'تقرير' }),
  svc('corporate-training', 'consulting', 'Corporate training', 'تدريب مؤسسي', ['corporate', 'تدريب'], ['session', 'daily'], 'daily', 'consulting', 8, 1, { en: 'day', ar: 'يوم' }),
]

export const ALL_SERVICES = SEED_SERVICES
export const ALL_CATEGORIES = SEED_CATEGORIES

export const categoryById = (id: string): CategoryNode | undefined => SEED_CATEGORIES.find((c) => c.id === id)
export const serviceByIdNew = (id: string): ServiceNode | undefined => SEED_SERVICES.find((s) => s.id === id)

const normalize = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()

/** Finds services by name or synonym in either language. Deterministic, no model. */
export function searchServices(query: string, limit = 8, pool: ServiceNode[] = SEED_SERVICES): ServiceNode[] {
  const q = normalize(query)
  if (q.length < 2) return []
  const scored: { service: ServiceNode; score: number }[] = []
  for (const service of pool) {
    if (!service.enabled) continue
    const names = [service.name.en, service.name.ar, ...service.synonyms].map(normalize)
    let score = 0
    for (const name of names) {
      if (name === q) score = Math.max(score, 100)
      else if (name.startsWith(q)) score = Math.max(score, 70)
      else if (name.includes(q)) score = Math.max(score, 50)
      else if (q.includes(name) && name.length > 2) score = Math.max(score, 40)
    }
    if (score > 0) scored.push({ service, score })
  }
  return scored
    .sort((a, b) => b.score - a.score || a.service.name.en.localeCompare(b.service.name.en))
    .slice(0, limit)
    .map((row) => row.service)
}
