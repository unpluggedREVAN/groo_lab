-- Grooming Workspace - PostgreSQL Local Setup
-- Run: psql -U postgres -d grooming_workspace -f setup_database.sql
-- Or create DB first: createdb -U postgres grooming_workspace

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'done', 'blocked', 'cancelled')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  type text NOT NULL DEFAULT 'other' CHECK (type IN ('psm', 'automation', 'admin', 'meeting', 'report', 'other')),
  due_date date,
  linked_project_id uuid,
  linked_process_id uuid,
  tags text[] DEFAULT '{}',
  notes text DEFAULT '',
  is_recurring boolean DEFAULT false,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS automation_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  title text NOT NULL,
  description text DEFAULT '',
  status text NOT NULL DEFAULT 'backlog' CHECK (status IN ('backlog', 'in_progress', 'on_hold', 'done', 'cancelled', 'scoping')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  phase text DEFAULT 'discovery',
  business_value text DEFAULT '',
  effort_estimate text DEFAULT '',
  stakeholders jsonb DEFAULT '[]',
  scope text DEFAULT '',
  tech_stack text[] DEFAULT '{}',
  data_sources_used text[] DEFAULT '{}',
  tools_used text[] DEFAULT '{}',
  blockers text DEFAULT '',
  start_date date,
  target_date date,
  tags text[] DEFAULT '{}',
  notes text DEFAULT '',
  progress_pct integer DEFAULT 0 CHECK (progress_pct >= 0 AND progress_pct <= 100),
  file_urls jsonb DEFAULT '[]',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS psm_processes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  description text DEFAULT '',
  cadence text DEFAULT '',
  category text DEFAULT 'general',
  data_sources jsonb DEFAULT '[]',
  sap_transactions jsonb DEFAULT '[]',
  rpma_reports jsonb DEFAULT '[]',
  key_metrics jsonb DEFAULT '[]',
  rules jsonb DEFAULT '[]',
  stakeholders jsonb DEFAULT '[]',
  step_by_step jsonb DEFAULT '[]',
  output text DEFAULT '',
  tags text[] DEFAULT '{}',
  notes text DEFAULT '',
  file_urls jsonb DEFAULT '[]',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS knowledge_base (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  term text NOT NULL,
  acronym text DEFAULT '',
  definition text NOT NULL,
  context text DEFAULT '',
  category text DEFAULT 'general',
  related_terms text[] DEFAULT '{}',
  examples text DEFAULT '',
  importance text DEFAULT 'medium',
  tags text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS people (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  role text DEFAULT '',
  area text DEFAULT '',
  bu text DEFAULT '',
  region text DEFAULT '',
  email text DEFAULT '',
  teams_alias text DEFAULT '',
  is_manager boolean DEFAULT false,
  manager_id uuid,
  tags text[] DEFAULT '{}',
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS vendors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text DEFAULT '',
  country text DEFAULT '',
  region text DEFAULT '',
  contact_name text DEFAULT '',
  contact_email text DEFAULT '',
  spend_category text DEFAULT '',
  materials text[] DEFAULT '{}',
  sap_vendor_code text DEFAULT '',
  performance_tier text DEFAULT 'standard',
  otif_target numeric DEFAULT 95,
  lead_time_weeks numeric DEFAULT 0,
  moq_units numeric DEFAULT 0,
  currency text DEFAULT 'USD',
  tags text[] DEFAULT '{}',
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tools_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL DEFAULT 'tool',
  description text DEFAULT '',
  url_or_path text DEFAULT '',
  access_method text DEFAULT '',
  login_required boolean DEFAULT false,
  category text DEFAULT 'general',
  tags text[] DEFAULT '{}',
  notes text DEFAULT '',
  is_favorite boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS data_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  tool text NOT NULL DEFAULT '',
  location_detail text DEFAULT '',
  fields_available text[] DEFAULT '{}',
  filters text DEFAULT '',
  use_case text DEFAULT '',
  how_to_access text DEFAULT '',
  tags text[] DEFAULT '{}',
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS weekly_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  week_of date NOT NULL,
  content text DEFAULT '',
  wins text DEFAULT '',
  blockers text DEFAULT '',
  focus_next_week text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS opportunity_tracker (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  vendor_id uuid,
  category text DEFAULT 'cost_savings',
  description text DEFAULT '',
  estimated_value text DEFAULT '',
  status text DEFAULT 'identified',
  owner text DEFAULT '',
  target_date date,
  tags text[] DEFAULT '{}',
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- SEED DATA

INSERT INTO knowledge_base (term, acronym, definition, context, category, related_terms, examples, importance, tags) VALUES
('Purchasing Supply Management', 'PSM', 'Función dentro de P&G responsable de gestionar la relación con proveedores, negociación de contratos, órdenes de compra y asegurar el suministro continuo de materiales.', 'En Grooming LA, el rol PSM cubre la gestión completa del ciclo de compras: desde la planificación de la demanda hasta la ejecución de POs y seguimiento de entregas.', 'psm', ARRAY['PO', 'Vendor', 'SAP', 'PUMA'], 'Revisión mensual de POs, negociación anual de contratos, gestión de MOQs y lead times.', 'critical', ARRAY['core', 'rol']),
('Purchase Management', 'PUMA', 'Proceso mensual de revisión y gestión de órdenes de compra. Incluye análisis de MOS, validación de POs abiertas, identificación de riesgos de suministro y alineación con planeación.', 'El PUMA deck es el entregable principal: un deck con la situación actual de todos los materiales, MOS actual vs target, POs abiertas y acciones pendientes.', 'psm', ARRAY['MOS', 'PO', 'SAP', 'RPMA'], 'Deck mensual de PUMA con estado de materiales críticos, semáforo de MOS, acciones del mes.', 'critical', ARRAY['proceso-mensual', 'deck']),
('Months of Supply', 'MOS', 'Métrica que indica cuántos meses de cobertura de inventario existen para un material dado. MOS = Inventario disponible / Consumo mensual promedio.', 'En Grooming LA, el target de MOS varía por material (típicamente 1.5-3 meses). MOS muy alto implica capital inmovilizado; MOS bajo implica riesgo de desabasto.', 'kpi', ARRAY['PUMA', 'Inventario', 'BMOQ', 'SAP'], 'Material A tiene 2.3 MOS (inventario de 46K units, consumo promedio 20K/mes).', 'critical', ARRAY['kpi', 'inventario']),
('Base Minimum Order Quantity', 'BMOQ', 'Cantidad mínima de pedido establecida como base para un material con un proveedor específico. Acordada en contrato y cargada en SAP.', 'El BMOQ es una restricción de compra que impacta directamente el MOS. Un BMOQ alto en materiales de bajo consumo puede generar sobreinventario.', 'psm', ARRAY['MOQ', 'WAMOQ', 'SAP', 'Vendor'], 'Si un proveedor tiene BMOQ de 10,000 units y el consumo mensual es 3,000, cada PO cubre ~3.3 meses.', 'high', ARRAY['restriccion', 'proveedor']),
('Weighted Average Minimum Order Quantity', 'WAMOQ', 'Promedio ponderado de los MOQs de todos los materiales de un proveedor o categoría, ponderado por el volumen de compra de cada material.', 'Métrica usada para comparar competitividad de proveedores y como input en negociaciones anuales.', 'kpi', ARRAY['BMOQ', 'MOQ', 'WALT'], 'Proveedor X tiene WAMOQ de 8,500 units vs benchmark de mercado de 5,000.', 'high', ARRAY['kpi', 'negociacion']),
('Weighted Average Lead Time', 'WALT', 'Promedio ponderado del lead time de todos los materiales de un proveedor, ponderado por volumen de compra.', 'Métrica clave para evaluar la responsividad de un proveedor. Un WALT alto limita la flexibilidad de la cadena de suministro.', 'kpi', ARRAY['Lead Time', 'WAMOQ', 'MOS'], 'Proveedor Y tiene WALT de 12 semanas; target estratégico es reducir a 8 semanas.', 'high', ARRAY['kpi', 'lead-time']),
('Rough Cut Capacity Planning', 'RCCP', 'Proceso de planificación de capacidad a mediano/largo plazo que valida si los planes de producción son factibles dado la capacidad disponible de proveedores y plantas.', 'En Grooming LA, el RCCP se usa para identificar cuellos de botella en proveedores clave antes de que se materialicen en el short term.', 'supply_chain', ARRAY['PUMA', 'MPS', 'Capacidad'], 'El RCCP Q3 identifica que Proveedor Z no tiene capacidad para el plan de julio debido a shutdown de planta.', 'high', ARRAY['planeacion', 'capacidad']),
('Global Sourcing Strategy', 'GSS', 'Estrategia global de P&G para la gestión de proveedores y categorías de compra. Define el portafolio de proveedores, criterios de calificación y dirección estratégica de sourcing.', 'El GSS establece qué proveedores son estratégicos, cuáles son preferred y cuáles son commodity. Impacta decisiones de dual sourcing y desarrollo de nuevos proveedores.', 'psm', ARRAY['Vendor', 'WAMOQ', 'WALT', 'PSM'], 'Según GSS, los empaques de cartón tienen dual source mandatorio para materiales críticos.', 'high', ARRAY['estrategia', 'global']),
('On Time In Full', 'OTIF', 'Métrica de desempeño de proveedor que mide el porcentaje de pedidos entregados a tiempo (On Time) y con la cantidad completa (In Full).', 'Target estándar de P&G es 95%+ OTIF. Es el KPI principal de performance de proveedor y base para los scorecards.', 'kpi', ARRAY['Vendor', 'PO', 'Lead Time'], 'Proveedor A tiene OTIF de 89% en Q2 vs target 95%; requiere plan de acción.', 'critical', ARRAY['kpi', 'vendor-performance']),
('Purchase Order', 'PO', 'Orden de compra formal generada en SAP que representa el compromiso de compra con un proveedor. Incluye material, cantidad, precio, fecha de entrega y condiciones.', 'Las POs se generan en SAP transacción ME21N y se consultan en ME2N/ME2L. La gestión de POs abiertas es parte del día a día del rol PSM.', 'psm', ARRAY['SAP', 'PUMA', 'MOS'], 'PO 4500123456 para Material X, 5,000 units, entrega 15-Mar.', 'critical', ARRAY['sap', 'ejecucion']),
('Regional Performance Management Analytics', 'RPMA', 'Herramienta de reporteo en Power BI usada en P&G LA para visualizar KPIs de supply chain, compras y desempeño de proveedores.', 'RPMA contiene reportes de MOS por categoría, OTIF por proveedor, spend analytics, y otros dashboards clave. Es la fuente principal de datos visualizados para el rol.', 'tools', ARRAY['Power BI', 'MOS', 'OTIF', 'SAP'], 'El reporte de MOS en RPMA muestra semáforo por material con drill-down por planta.', 'critical', ARRAY['herramienta', 'reporteo', 'power-bi']),
('Business Unit', 'BU', 'Unidad de negocio dentro de P&G. Grooming es la BU responsable de los productos de afeitado y cuidado del hombre (Gillette, Venus en algunos mercados).', 'La jerarquía es: P&G Global > Sector (SBU) > BU > Categoría > Marca > Material. En la región LA, Grooming BU coordina con múltiples países.', 'pg_structure', ARRAY['SBU', 'Grooming', 'LA'], 'Grooming BU incluye categorías: Blades & Razors, Shave Prep, Grooming Devices.', 'high', ARRAY['estructura', 'organizacional']),
('Databricks', '', 'Plataforma de data engineering y analytics basada en Apache Spark. P&G la usa para procesamiento de grandes volúmenes de datos de supply chain y automatización de pipelines.', 'En el rol de automation, Databricks es clave para procesar datos de SAP, crear pipelines automatizados y generar los inputs para dashboards y herramientas.', 'tools', ARRAY['SAP', 'Python', 'RPMA', 'Automation'], 'Pipeline en Databricks que extrae datos de SAP, calcula MOS y carga en Power BI automáticamente.', 'high', ARRAY['herramienta', 'datos', 'automation']),
('SAP', '', 'Sistema ERP (Enterprise Resource Planning) de P&G. Es la fuente de verdad para inventarios, órdenes de compra, demanda, precios y datos maestros de materiales y proveedores.', 'Transacciones clave para el rol: ME21N (crear PO), ME2N (listar POs), MB52 (inventario), MD04 (situación de necesidades), MMBE (overview de stock).', 'tools', ARRAY['PO', 'MOS', 'RPMA', 'Databricks'], 'ME2N para ver todas las POs abiertas del período. MB52 para inventario actual.', 'critical', ARRAY['herramienta', 'erp', 'datos']),
('Material Requirements Planning', 'MRP', 'Proceso automático en SAP que calcula las necesidades de materiales basado en el plan de producción y el inventario disponible, generando propuestas de compra.', 'El MRP corre periódicamente (diario/semanal en P&G) y genera PR (Purchase Requisitions) que el purchaser convierte en POs.', 'supply_chain', ARRAY['SAP', 'PO', 'PR', 'MOS'], 'El MRP genera PR para 10,000 units de Material B con fecha need de 20-Feb.', 'high', ARRAY['planeacion', 'sap']),
('Purchase Requisition', 'PR', 'Solicitud de compra generada automáticamente por MRP en SAP o manualmente. El purchaser la convierte en PO para formalizar el pedido al proveedor.', 'Las PRs aparecen en la bandeja de trabajo del purchaser en SAP transacción ME57. La conversión PR->PO es parte del ciclo diario.', 'psm', ARRAY['PO', 'SAP', 'MRP'], 'MRP genera PR → Purchaser convierte a PO → Proveedor confirma entrega.', 'high', ARRAY['sap', 'ejecucion']),
('Latin America', 'LA', 'Región geográfica que agrupa los mercados de América Latina en P&G. El equipo de Grooming Purchases LA gestiona compras para todos los países de la región.', 'LA como región tiene particularidades: volatilidad cambiaria, proveedores locales y globales, regulaciones de importación por país, etc.', 'pg_structure', ARRAY['BU', 'Region', 'GSS'], 'Proveedor global con planta en México, distribución a Brasil, Argentina, Colombia, etc.', 'high', ARRAY['region', 'organizacional']),
('Cost Savings', '', 'Reducción de costo vs precio previo o vs benchmark de mercado logrado a través de negociación, sourcing alternativo u otras iniciativas.', 'Los savings son un KPI clave del rol de Purchases. Se reportan mensualmente y contribuyen al P&L de la BU. Tipos: price savings, payment term savings, productivity savings.', 'finance', ARRAY['Negociacion', 'Vendor', 'GSS', 'Spend'], 'Negociación de precio con Proveedor X generó $150K USD en savings en Q1.', 'high', ARRAY['kpi', 'financiero']),
('Grooming', '', 'Business Unit de P&G responsable de productos de cuidado masculino. Portafolio principal: Gillette (blades, razors, shave gel, aftershave), Braun (afeitadoras eléctricas).', 'Grooming es una de las BUs más grandes de P&G globalmente. En LA, opera en todos los países con materiales locales e importados.', 'pg_structure', ARRAY['BU', 'Gillette', 'Braun', 'LA'], 'Categorías en Grooming LA: Blades & Razors, Shave Preparations, Grooming Devices.', 'critical', ARRAY['bu', 'contexto']),
('Spend Analytics', '', 'Análisis del gasto total de compras, desglosado por categoría, proveedor, país, material. Permite identificar oportunidades de savings y concentración de riesgo.', 'Datos de spend vienen de SAP y se visualizan en RPMA. El análisis de spend es input para negociaciones anuales y estrategia de sourcing.', 'finance', ARRAY['SAP', 'RPMA', 'GSS', 'Savings'], 'Spend analytics muestra que 3 proveedores concentran el 70% del gasto en empaques.', 'high', ARRAY['finanzas', 'analisis']),
('Working Capital', '', 'Capital de trabajo asociado al inventario y cuentas por pagar/cobrar. En PSM, reducir el working capital implica bajar inventarios (MOS más ajustados) y alargar payment terms.', 'Cada mes de MOS que se reduce en materiales representa capital liberado. P&G tiene targets agresivos de working capital optimization.', 'finance', ARRAY['MOS', 'BMOQ', 'Payment Terms'], 'Reducir MOS promedio de 2.5 a 2.0 meses = $X MM en working capital liberado.', 'medium', ARRAY['finanzas', 'inventario']),
('Dual Source', '', 'Estrategia de tener dos proveedores calificados para un material crítico, reduciendo el riesgo de single source.', 'El GSS mandata dual source para materiales críticos. Requiere mantener ambos proveedores activos con un volumen mínimo.', 'psm', ARRAY['GSS', 'Risk', 'Vendor'], 'Material de empaque crítico tiene Proveedor A (70% volumen) y Proveedor B (30% volumen).', 'medium', ARRAY['riesgo', 'estrategia']),
('Fiscal Year', 'FY', 'Año fiscal de P&G. Inicia el 1 de julio y termina el 30 de junio del año siguiente. Ej: FY25/26 = Jul 2025 - Jun 2026.', 'Todos los planes, budgets y targets se manejan en FY. Importante para contexto de reportes y negociaciones anuales.', 'pg_structure', ARRAY['Budget', 'Savings', 'KPI'], 'FY25/26 target de savings: $X MM. Q1 FY26 = Jul-Sep 2025.', 'high', ARRAY['estructura', 'finanzas']),
('Quarterly Business Review', 'QBR', 'Revisión trimestral formal con proveedores estratégicos. Incluye performance review (OTIF, calidad), alineación de forecast, riesgos y oportunidades.', 'El QBR es la reunión más importante con proveedores tier 1. Se prepara scorecard detallado y se definen acciones para el próximo trimestre.', 'psm', ARRAY['OTIF', 'Vendor', 'Scorecard'], 'QBR con Proveedor X cada trimestre: presentar OTIF, definir mejoras, alinear capacidad.', 'medium', ARRAY['vendor', 'reunion', 'trimestral']),
('S&OP', '', 'Sales & Operations Planning. Proceso mensual de alineación entre demanda (ventas/forecast) y oferta (producción/compras) para asegurar el plan de negocio.', 'En S&OP, el área de Purchases es clave para validar la factibilidad del plan desde la perspectiva de suministro de materiales y capacidad de proveedores.', 'supply_chain', ARRAY['RCCP', 'Forecast', 'Planning', 'MOS'], 'El S&OP mensual valida que el plan de producción de Q2 es factible con el inventario y los proveedores actuales.', 'high', ARRAY['planeacion', 'proceso'])
ON CONFLICT DO NOTHING;

INSERT INTO psm_processes (code, name, description, cadence, category, data_sources, sap_transactions, rpma_reports, key_metrics, rules, step_by_step, output, tags, file_urls) VALUES
('PUMA-01', 'PUMA Monthly Review', 'Revisión mensual completa del estado de compras. Análisis de MOS actual vs target, POs abiertas, riesgos de suministro, materiales críticos y acciones del período.', 'Mensual - cierre los primeros 5 días hábiles del mes', 'review',
'[{"name": "SAP MB52", "desc": "Inventario actual por material"}, {"name": "SAP ME2N", "desc": "POs abiertas"}, {"name": "RPMA MOS Dashboard", "desc": "Semáforo de MOS"}, {"name": "SAP MD04", "desc": "Situación de necesidades"}]',
'[{"tx": "MB52", "desc": "Ver inventario unrestricted por material/planta"}, {"tx": "ME2N", "desc": "Listar POs abiertas"}, {"tx": "MD04", "desc": "Ver stock/requirements list"}, {"tx": "MMBE", "desc": "Stock overview"}]',
'[{"report": "MOS by Category", "desc": "Semáforo de MOS por categoría y material"}, {"report": "Open PO Tracker", "desc": "Estado de POs con fecha confirmada vs solicitada"}]',
'[{"metric": "MOS", "target": "1.5-3 meses según material"}, {"metric": "OTIF", "target": ">95%"}, {"metric": "POs on time", "target": ">90%"}]',
'[{"rule": "MOS < 1 mes = riesgo crítico, escalada inmediata"}, {"rule": "MOS > 4 meses = sobrestocks, revisar cancelaciones"}, {"rule": "POs con delivery overdue > 2 semanas requieren acción"}]',
'[{"step": 1, "action": "Extraer datos de SAP: MB52 (inventario) + ME2N (POs)"}, {"step": 2, "action": "Calcular MOS por material = Inventario / Consumo mensual promedio"}, {"step": 3, "action": "Clasificar materiales: verde/amarillo/rojo por MOS"}, {"step": 4, "action": "Revisar POs abiertas con fechas comprometidas"}, {"step": 5, "action": "Identificar materiales críticos y definir acciones"}, {"step": 6, "action": "Preparar PUMA deck con semáforos y acciones"}, {"step": 7, "action": "Presentar a Cristian Rojas y equipo"}]',
'PUMA Deck mensual con semáforo de materiales, acciones y seguimiento', ARRAY['mensual', 'reporte', 'critico'], '[]'),
('BMOQ-01', 'BMOQ Calculation & Maintenance', 'Cálculo y actualización de la Base Minimum Order Quantity para materiales. Considera el MOQ del proveedor, consumo histórico y target de MOS.', 'Anual (revisión) + Ad hoc cuando hay cambios de proveedor o especificación', 'analysis',
'[{"name": "SAP ME1M", "desc": "Info records con MOQ del proveedor"}, {"name": "SAP MC.9", "desc": "Consumo histórico"}, {"name": "Contratos del proveedor", "desc": "MOQ contractual"}]',
'[{"tx": "ME1M", "desc": "Ver purchasing info records con MOQ"}, {"tx": "MC.9", "desc": "Análisis de consumo histórico"}, {"tx": "MM02", "desc": "Ver/modificar datos maestros de material"}]',
'[{"report": "BMOQ vs Consumption Analysis", "desc": "Comparativa BMOQ vs consumo mensual por material"}]',
'[{"metric": "BMOQ/Consumo mensual", "target": "< 2 meses de cobertura"}]',
'[{"rule": "BMOQ no debe cubrir más de 2 meses de consumo sin justificación"}, {"rule": "Cambios de BMOQ requieren aprobación de manager"}, {"rule": "BMOQ debe estar alineado con el contrato vigente del proveedor"}]',
'[{"step": 1, "action": "Extraer MOQs actuales de SAP (ME1M)"}, {"step": 2, "action": "Calcular consumo mensual promedio (últimos 3-6 meses)"}, {"step": 3, "action": "Calcular cobertura implícita: BMOQ/consumo mensual"}, {"step": 4, "action": "Identificar materiales con BMOQ desproporcionado"}, {"step": 5, "action": "Negociar reducción con proveedores cuando aplique"}, {"step": 6, "action": "Actualizar datos maestros en SAP"}]',
'Tabla actualizada de BMOQs en SAP + análisis comparativo', ARRAY['restricciones', 'proveedor', 'datos-maestros'], '[]'),
('MOS-01', 'MOS Monitoring & Alert Management', 'Monitoreo continuo de Months of Supply para todos los materiales del portafolio. Identificación temprana de riesgos y oportunidades.', 'Semanal (monitoreo) + Mensual (PUMA)', 'reporting',
'[{"name": "RPMA MOS Report", "desc": "Dashboard principal de MOS"}, {"name": "SAP MB52", "desc": "Inventario en tiempo real"}, {"name": "SAP MC48", "desc": "Forecast de consumo"}]',
'[{"tx": "MB52", "desc": "Inventario disponible"}, {"tx": "MC48", "desc": "Forecast de necesidades"}, {"tx": "MD04", "desc": "Verificar necesidades vs stock"}]',
'[{"report": "MOS by Material", "desc": "MOS actual vs target con semáforo"}, {"report": "MOS Trend", "desc": "Tendencia de MOS en los últimos 3 meses"}]',
'[{"metric": "MOS actual", "target": "RM: 1.5 mes, PM: 2 meses"}]',
'[{"rule": "Semáforo rojo: MOS < 1 mes para cualquier material"}, {"rule": "Semáforo amarillo: MOS < target definido"}, {"rule": "Semáforo verde: MOS dentro de rango objetivo"}, {"rule": "Alerta de sobrestock: MOS > 4 meses sin justificación"}]',
'[{"step": 1, "action": "Abrir RPMA y navegar a MOS Dashboard"}, {"step": 2, "action": "Filtrar por BU: Grooming, Region: LA"}, {"step": 3, "action": "Identificar materiales en rojo/amarillo"}, {"step": 4, "action": "Validar en SAP (MB52) para confirmar datos"}, {"step": 5, "action": "Para rojo: generar PO urgente o escalar"}, {"step": 6, "action": "Para sobrestock: evaluar cancelación/postergación de POs"}]',
'Lista de acciones priorizada por color de semáforo', ARRAY['semanal', 'kpi', 'inventario'], '[]'),
('NEG-01', 'Annual Vendor Negotiation', 'Proceso de negociación anual de condiciones comerciales con proveedores estratégicos. Cubre precios, MOQs, lead times, payment terms y condiciones especiales.', 'Anual - Q3/Q4 para vigencia año siguiente', 'negotiation',
'[{"name": "Spend Analytics SAP", "desc": "Gasto histórico por proveedor"}, {"name": "RPMA OTIF Report", "desc": "Performance del proveedor"}, {"name": "Market benchmark data", "desc": "Precios de mercado"}]',
'[{"tx": "ME1M", "desc": "Info records actuales"}, {"tx": "ME2L", "desc": "POs históricas por proveedor"}]',
'[{"report": "Vendor Scorecard", "desc": "Performance OTIF, calidad, responsividad"}, {"report": "Spend by Vendor", "desc": "Análisis de gasto por proveedor"}]',
'[{"metric": "Price reduction target", "target": "Según budget y benchmark"}, {"metric": "MOQ reduction", "target": "Reducir WAMOQ < benchmark"}, {"metric": "Lead time reduction", "target": "Reducir WALT"}]',
'[{"rule": "Toda negociación debe tener análisis de spend y benchmark previo"}, {"rule": "Condiciones acordadas deben reflejarse en contratos actualizados en SAP"}, {"rule": "Savings obtenidos se reportan al finance mensualmente"}]',
'[{"step": 1, "action": "Preparar análisis de spend y performance del proveedor"}, {"step": 2, "action": "Definir objetivos de negociación (precio, MOQ, lead time)"}, {"step": 3, "action": "Primera reunión: presentar datos y expectativas"}, {"step": 4, "action": "Intercambio de propuestas"}, {"step": 5, "action": "Acuerdo final y validación legal"}, {"step": 6, "action": "Actualizar SAP: info records, contratos"}, {"step": 7, "action": "Reportar savings al finance"}]',
'Contrato actualizado, condiciones en SAP, reporte de savings', ARRAY['negociacion', 'anual', 'savings'], '[]'),
('PO-01', 'PO Creation & Follow-up', 'Proceso diario de creación de Purchase Orders a partir de PRs del MRP y seguimiento hasta entrega confirmada.', 'Diario', 'execution',
'[{"name": "SAP ME57", "desc": "Bandeja de PRs pendientes"}, {"name": "SAP ME2N", "desc": "POs abiertas"}, {"name": "Proveedor", "desc": "Confirmaciones de pedido"}]',
'[{"tx": "ME57", "desc": "Asignar y procesar PRs"}, {"tx": "ME21N", "desc": "Crear PO manualmente"}, {"tx": "ME2N", "desc": "Monitorear POs abiertas"}, {"tx": "ME22N", "desc": "Modificar PO existente"}]',
'[{"report": "Open PO Tracker", "desc": "Estado de todas las POs abiertas con fechas"}]',
'[{"metric": "PO Conversion time", "target": "< 24 horas desde PR"}, {"metric": "Order confirmation rate", "target": ">95%"}]',
'[{"rule": "PRs de MRP deben convertirse en máximo 24 horas"}, {"rule": "Toda PO requiere confirmación de fecha del proveedor"}, {"rule": "POs con fecha vencida más de 7 días requieren escalada"}]',
'[{"step": 1, "action": "Revisar bandeja ME57 en SAP"}, {"step": 2, "action": "Validar datos: material, cantidad, fecha, proveedor"}, {"step": 3, "action": "Convertir PR a PO"}, {"step": 4, "action": "Enviar PO al proveedor y solicitar confirmación"}, {"step": 5, "action": "Registrar fecha confirmada en SAP"}, {"step": 6, "action": "Seguimiento a POs con fecha próxima o vencida"}]',
'POs creadas y confirmadas en SAP con fechas de entrega', ARRAY['diario', 'ejecucion', 'sap'], '[]'),
('RCCP-01', 'RCCP Analysis', 'Análisis de capacidad rough cut para validar que los planes de producción son ejecutables con la capacidad actual de proveedores clave.', 'Trimestral + cuando hay cambios de plan significativos', 'planning',
'[{"name": "SAP MP38", "desc": "MPS para capacidad"}, {"name": "Proveedor", "desc": "Capacidad disponible declarada"}, {"name": "Forecast de ventas", "desc": "Plan de demanda"}]',
'[{"tx": "MC87", "desc": "Rough cut planning - capacity evaluation"}, {"tx": "MP38", "desc": "MPS display"}, {"tx": "MD61", "desc": "Planned independent requirements"}]',
'[{"report": "Capacity vs Demand", "desc": "Gap analysis de capacidad por proveedor"}]',
'[{"metric": "Capacity utilization", "target": "70-85% ideal"}, {"metric": "Capacity gaps", "target": "0 gaps unaddressed"}]',
'[{"rule": "RCCP debe correrse con al menos 3 meses de anticipación"}, {"rule": "Gaps identificados requieren plan de mitigación dentro de 2 semanas"}, {"rule": "Proveedores deben confirmar capacidad para peaks de demanda"}]',
'[{"step": 1, "action": "Obtener plan de demanda actualizado"}, {"step": 2, "action": "Mapear plan a capacidad requerida por proveedor"}, {"step": 3, "action": "Comparar con capacidad disponible declarada"}, {"step": 4, "action": "Identificar gaps de capacidad"}, {"step": 5, "action": "Desarrollar plan de mitigación para gaps críticos"}, {"step": 6, "action": "Validar con planner y proveedor"}]',
'Reporte de capacidad con gaps y planes de mitigación', ARRAY['planeacion', 'trimestral', 'capacidad'], '[]')
ON CONFLICT DO NOTHING;

INSERT INTO automation_projects (code, title, description, status, priority, phase, business_value, effort_estimate, tech_stack, data_sources_used, tools_used, tags, progress_pct, file_urls) VALUES
('AUTO-001', 'PUMA Deck Automation', 'Automatización completa del PUMA monthly deck. Extracción automática de datos de SAP y RPMA, cálculo de MOS, semáforos y generación del deck.', 'in_progress', 'critical', 'development', 'Reduce tiempo de preparación del PUMA deck de ~8 horas a ~30 minutos. Elimina errores manuales.', 'Alto - ~3 meses', ARRAY['Python', 'Databricks', 'SAP API', 'Power BI'], ARRAY['SAP MB52', 'SAP ME2N', 'SAP MC.9', 'RPMA MOS Report'], ARRAY['Databricks', 'SAP', 'RPMA', 'python-pptx'], ARRAY['automatizacion', 'puma', 'critico'], 35, '[]'),
('AUTO-002', 'MOQ Optimization Dashboard', 'Dashboard interactivo para analizar y optimizar MOQs por material/proveedor.', 'scoping', 'high', 'scoping', 'Permite identificar materiales donde el MOQ genera sobreinventario innecesario.', 'Medio - ~2 meses', ARRAY['Power BI', 'SAP', 'Python', 'Databricks'], ARRAY['SAP ME1M', 'SAP MB52', 'SAP MC.9'], ARRAY['Power BI', 'SAP', 'Databricks'], ARRAY['moq', 'inventario', 'working-capital'], 10, '[]'),
('AUTO-003', 'Lead Time Tracker & Alert System', 'Sistema de tracking de lead times reales vs confirmados por proveedor.', 'backlog', 'high', 'discovery', 'Mejora visibilidad de lead times reales. Permite anticipar problemas de suministro.', 'Medio - ~6 semanas', ARRAY['Python', 'SAP', 'Power BI'], ARRAY['SAP ME2N', 'SAP GR dates', 'SAP PO confirmation dates'], ARRAY['SAP', 'Power BI', 'Databricks'], ARRAY['lead-time', 'alertas', 'proveedor'], 0, '[]'),
('AUTO-004', 'Vendor Scorecard Automation', 'Generación automática de scorecards de proveedores con datos de OTIF, calidad, lead time y responsividad.', 'backlog', 'high', 'discovery', 'Elimina 4-6 horas de trabajo manual por ciclo.', 'Medio - ~2 meses', ARRAY['Python', 'SAP', 'Power BI', 'Databricks'], ARRAY['SAP OTIF data', 'QM system', 'RPMA Vendor Performance'], ARRAY['SAP', 'Power BI', 'Databricks', 'python-pptx'], ARRAY['scorecard', 'vendor', 'automatizacion'], 0, '[]'),
('AUTO-005', 'PO Tracking & Expediting Tool', 'Herramienta para tracking automatizado de POs abiertas.', 'backlog', 'medium', 'discovery', 'Reduce tiempo de expediting manual.', 'Bajo-Medio - ~4 semanas', ARRAY['Python', 'SAP', 'Outlook API'], ARRAY['SAP ME2N', 'SAP GR data'], ARRAY['SAP', 'Python', 'Outlook'], ARRAY['pos', 'expediting', 'alertas'], 0, '[]'),
('AUTO-006', 'Spend Analytics Dashboard', 'Dashboard de spend analytics en Power BI con datos de SAP.', 'in_progress', 'high', 'pilot', 'Visibilidad completa del spend para toma de decisiones estratégicas.', 'Alto - ~3 meses total', ARRAY['Power BI', 'SAP', 'Databricks', 'Python'], ARRAY['SAP FI data', 'SAP MM data', 'SAP PO history'], ARRAY['Power BI', 'SAP', 'Databricks'], ARRAY['spend', 'analytics', 'dashboard'], 60, '[]'),
('AUTO-007', 'Demand-Supply Alignment Tool', 'Herramienta que compara automáticamente el forecast de demanda contra el plan de compras.', 'backlog', 'medium', 'discovery', 'Mejora alineación entre purchasing y planning.', 'Alto - ~4 meses', ARRAY['Python', 'SAP', 'Power BI', 'Databricks'], ARRAY['SAP MD61', 'SAP MB52', 'SAP ME2N', 'Forecast data'], ARRAY['SAP', 'Databricks', 'Power BI'], ARRAY['demand', 'supply', 'planeacion'], 0, '[]'),
('AUTO-008', 'Supplier Communication Portal', 'Portal centralizado para comunicación con proveedores.', 'backlog', 'low', 'discovery', 'Centraliza comunicación dispersa en emails.', 'Alto - ~5 meses', ARRAY['React', 'Node.js', 'Supabase', 'Email API'], ARRAY['SAP PO data', 'Internal comms'], ARRAY['React', 'Email', 'SAP'], ARRAY['proveedor', 'comunicacion', 'portal'], 0, '[]'),
('AUTO-009', 'RCCP Automation', 'Automatización del proceso de RCCP.', 'backlog', 'medium', 'discovery', 'Reduce tiempo del análisis RCCP de 2 días a 2 horas.', 'Alto - ~3 meses', ARRAY['Python', 'SAP', 'Power BI', 'Databricks'], ARRAY['SAP MP38', 'SAP MD61', 'Vendor capacity data'], ARRAY['SAP', 'Databricks', 'Power BI'], ARRAY['rccp', 'capacidad', 'planeacion'], 0, '[]'),
('AUTO-010', 'Forecast Accuracy Tracker', 'Herramienta que compara el forecast vs lo que realmente se compró/consumió.', 'backlog', 'medium', 'scoping', 'Identifica materiales con forecast poco confiable.', 'Bajo-Medio - ~3 semanas', ARRAY['Python', 'SAP', 'Databricks', 'Power BI'], ARRAY['SAP MD61', 'SAP MC.9', 'SAP GR data'], ARRAY['SAP', 'Databricks', 'Power BI'], ARRAY['forecast', 'accuracy', 'kpi'], 5, '[]'),
('AUTO-011', 'Price Variance Analysis Tool', 'Análisis automático de variaciones de precio en compras.', 'backlog', 'medium', 'discovery', 'Mejora control de precios y facilita identificación de savings opportunities.', 'Medio - ~6 semanas', ARRAY['Python', 'SAP', 'Power BI'], ARRAY['SAP ME2N price data', 'SAP FI data', 'Market price data'], ARRAY['SAP', 'Power BI', 'Databricks'], ARRAY['precio', 'variancia', 'savings'], 0, '[]'),
('AUTO-012', 'Inventory MOS Dashboard', 'Dashboard en tiempo real de MOS por material, categoría y planta.', 'in_progress', 'critical', 'testing', 'Visibilidad en tiempo real del MOS. Reemplaza proceso manual.', 'Medio - ~2 meses total', ARRAY['Power BI', 'SAP', 'Databricks'], ARRAY['SAP MB52', 'SAP MC.9', 'SAP MD04'], ARRAY['Power BI', 'SAP', 'Databricks'], ARRAY['mos', 'inventario', 'dashboard', 'tiempo-real'], 75, '[]'),
('AUTO-013', 'Contract Management Tool', 'Repositorio digital de contratos con proveedores.', 'backlog', 'medium', 'discovery', 'Elimina gestión manual en Excel/SharePoint.', 'Alto - ~4 meses', ARRAY['React', 'Node.js', 'Supabase', 'SharePoint API'], ARRAY['Contratos PDF', 'SAP info records', 'SharePoint'], ARRAY['React', 'SharePoint', 'Supabase'], ARRAY['contratos', 'compliance', 'proveedor'], 0, '[]'),
('AUTO-014', 'Supplier Risk Assessment', 'Herramienta de evaluación de riesgo de proveedores.', 'scoping', 'high', 'scoping', 'Proactivo en identificar proveedores en riesgo.', 'Medio - ~2 meses', ARRAY['Python', 'Power BI', 'SAP', 'External data'], ARRAY['SAP vendor data', 'RPMA OTIF', 'External risk databases'], ARRAY['SAP', 'Power BI', 'Python'], ARRAY['riesgo', 'proveedor', 'supply-security'], 15, '[]'),
('AUTO-015', 'Procurement Reporting Suite', 'Suite integral de reportes de procurement.', 'backlog', 'medium', 'discovery', 'Consolida todos los reportes dispersos.', 'Muy alto - ~6 meses', ARRAY['Python', 'Power BI', 'SAP', 'Databricks', 'python-pptx'], ARRAY['SAP completo', 'RPMA', 'Databricks'], ARRAY['SAP', 'Power BI', 'Databricks', 'Python'], ARRAY['reporting', 'suite', 'consolidacion'], 0, '[]')
ON CONFLICT DO NOTHING;

INSERT INTO people (name, role, area, bu, region, email, is_manager, tags, notes) VALUES
('Cristian Rojas', 'Purchasing Manager', 'Purchases', 'Grooming', 'Latin America', 'cristian.rojas@pg.com', true, ARRAY['manager', 'grooming', 'la'], 'Manager directo. Stakeholder principal del PUMA y revisiones mensuales.'),
('Jose (Yo)', 'Purchasing Specialist - PSM & Automation', 'Purchases', 'Grooming', 'Latin America', '', false, ARRAY['yo', 'psm', 'automation'], 'Rol dividido 50% PSM y 50% Automation Projects.'),
('Equipo Planning Grooming LA', 'Demand Planning', 'Planning', 'Grooming', 'Latin America', '', false, ARRAY['planning', 'demand', 'alineacion'], 'Equipo de planeación de demanda.'),
('Finance Business Partner LA', 'Finance BP', 'Finance', 'Grooming', 'Latin America', '', false, ARRAY['finance', 'savings', 'budget'], 'Reportes de savings, budget tracking y validación financiera.')
ON CONFLICT DO NOTHING;

INSERT INTO tools_resources (name, type, description, url_or_path, access_method, login_required, category, tags, is_favorite) VALUES
('SAP - ERP Principal', 'tool', 'Sistema ERP de P&G. Fuente de verdad para POs, inventario, materiales, proveedores y datos financieros.', 'Acceso via Citrix o SAP GUI local', 'Citrix workspace o SAP GUI. Requiere VPN P&G y credenciales SSO.', true, 'data', ARRAY['sap', 'erp', 'critico'], true),
('RPMA - Power BI Reports', 'tool', 'Regional Performance Management Analytics. Dashboards de Power BI con KPIs de supply chain.', 'https://powerbi.microsoft.com (interno P&G)', 'Browser con cuenta P&G.', true, 'reporting', ARRAY['power-bi', 'rpma', 'reportes', 'critico'], true),
('SAP TX: MB52 - Inventario', 'sap_tx', 'Muestra inventario unrestricted-use por material y planta.', 'SAP → Logística → Gestión de materiales → MB52', 'SAP GUI. Ingresar código de material y/o planta.', true, 'data', ARRAY['sap', 'inventario', 'mos'], true),
('SAP TX: ME2N - POs por número', 'sap_tx', 'Lista todas las Purchase Orders. Filtrar por proveedor, material, fecha.', 'SAP → Logística → Gestión de materiales → Compras → ME2N', 'SAP GUI.', true, 'data', ARRAY['sap', 'pos', 'proveedor'], true),
('SAP TX: ME57 - Asignar PRs', 'sap_tx', 'Bandeja de Purchase Requisitions pendientes. Vista diaria obligatoria.', 'SAP → Logística → Gestión de materiales → Compras → ME57', 'SAP GUI.', true, 'psm', ARRAY['sap', 'pr', 'diario'], true),
('SAP TX: MD04 - Situación de necesidades', 'sap_tx', 'Stock/Requirements list. Muestra inventario actual, recepciones programadas y necesidades futuras.', 'SAP → Logística → Gestión de materiales → MRP → MD04', 'SAP GUI.', true, 'data', ARRAY['sap', 'planeacion', 'stock'], true),
('RPMA: MOS Dashboard', 'rpma_report', 'Dashboard de Months of Supply. Semáforo por material/categoría.', 'RPMA → Supply Chain → MOS by Material', 'Power BI. Filtrar: BU=Grooming, Region=LA.', true, 'reporting', ARRAY['rpma', 'mos', 'semaforo', 'critico'], true),
('RPMA: Vendor Performance (OTIF)', 'rpma_report', 'Dashboard de performance de proveedores. OTIF, lead time actual vs comprometido.', 'RPMA → Procurement → Vendor Performance', 'Power BI. Filtrar por proveedor y período.', true, 'reporting', ARRAY['rpma', 'otif', 'vendor', 'critico'], true)
ON CONFLICT DO NOTHING;

INSERT INTO data_sources (name, tool, location_detail, fields_available, filters, use_case, how_to_access, tags) VALUES
('Inventario por Material', 'SAP', 'Transacción MB52. Tabla MARD en base de datos.', ARRAY['Material', 'Planta', 'Unrestricted Stock', 'In Quality Inspection', 'Blocked Stock', 'Unit of Measure'], 'Plant, Storage Location, Material number, Material Group', 'Calcular MOS actual. Base para PUMA deck.', 'SAP → MB52. Ingresar plant code y material group. Ejecutar.', ARRAY['inventario', 'mos', 'mb52']),
('Purchase Orders Abiertas', 'SAP', 'Transacción ME2N. Tablas EKKO y EKPO.', ARRAY['PO Number', 'Vendor', 'Material', 'Quantity', 'Delivery Date', 'Price', 'Currency', 'Open Quantity'], 'Purchasing Org, Vendor, Material, Delivery Date range, PO Status', 'Monitoreo de POs, PUMA deck, expediting.', 'SAP → ME2N. Selección: Purchasing Org, fecha de entrega. Status: Open.', ARRAY['pos', 'proveedor', 'me2n']),
('Consumo Histórico', 'SAP', 'Transacción MC.9 o MC48. Tabla MSEG.', ARRAY['Material', 'Planta', 'Período', 'Cantidad consumida', 'Valor'], 'Material, Planta, Período (meses)', 'Calcular consumo promedio para MOS.', 'SAP → MC.9. Seleccionar material, planta, rango de fechas.', ARRAY['consumo', 'historico', 'mos', 'mc9']),
('MOS Dashboard', 'RPMA', 'Power BI → RPMA → Supply Chain → MOS by Material', ARRAY['Material', 'Descripción', 'Categoría', 'MOS actual', 'MOS target', 'Semáforo', 'Planta', 'Región'], 'BU, Region, Category, Plant, Material, Period', 'Vista rápida de MOS con semáforo.', 'Power BI → workspace RPMA → reporte MOS by Material. Filtrar BU=Grooming, Region=LA.', ARRAY['mos', 'rpma', 'power-bi', 'semaforo'])
ON CONFLICT DO NOTHING;

INSERT INTO tasks (title, description, type, priority, status, tags, notes) VALUES
('Preparar PUMA Deck mensual', 'Extraer datos de SAP (MB52, ME2N), calcular MOS, preparar semáforos y deck para revisión con Cristian.', 'psm', 'urgent', 'pending', ARRAY['puma', 'mensual', 'deck'], 'Primer día hábil del mes. Ver proceso PUMA-01.'),
('Revisar PRs pendientes en ME57', 'Revisar bandeja de Purchase Requisitions y convertir a POs según prioridad.', 'psm', 'high', 'pending', ARRAY['pos', 'sap', 'diario'], 'Tarea diaria. Revisar cada mañana.'),
('Actualizar status proyectos automation', 'Revisar avance de AUTO-001 (PUMA Automation) y AUTO-012 (MOS Dashboard). Actualizar % progreso.', 'automation', 'medium', 'pending', ARRAY['automation', 'proyectos', 'status'], ''),
('Revisar OTIF de proveedores críticos en RPMA', 'Abrir RPMA → Vendor Performance. Identificar proveedores con OTIF < 95%. Documentar findings.', 'psm', 'medium', 'pending', ARRAY['otif', 'vendor', 'rpma'], 'Hacerlo semanalmente.'),
('Sincronización semanal con Cristian Rojas', 'Reunión 1:1 semanal. Preparar agenda: estado proyectos, issues de suministro, próximas negociaciones.', 'meeting', 'high', 'pending', ARRAY['reunion', 'cristian', 'semanal'], 'Preparar agenda con puntos de PSM y Automation.')
ON CONFLICT DO NOTHING;

INSERT INTO opportunity_tracker (title, category, description, estimated_value, status, tags) VALUES
('Reducción MOQ Proveedor Empaques', 'moq_reduction', 'Negociar reducción de MOQ en materiales de empaque de baja rotación.', '$80,000 USD en working capital liberado', 'identified', ARRAY['moq', 'empaques', 'working-capital']),
('Mejora OTIF Proveedor Plásticos', 'lead_time', 'Proveedor de resinas plásticas tiene OTIF de 87%. Plan de mejora para llegar a 95%.', 'Reducción de buffer stock + mejora de servicio', 'in_analysis', ARRAY['otif', 'plasticos', 'vendor-development']),
('Consolidación proveedores - Cartón', 'cost_savings', 'Actualmente 3 proveedores de cartón corrugado. Consolidar a 2 mejores performers.', '$120,000 USD en savings anuales estimados', 'identified', ARRAY['savings', 'carton', 'consolidacion'])
ON CONFLICT DO NOTHING;

INSERT INTO vendors (name, category, country, region, contact_name, spend_category, materials, performance_tier, otif_target, lead_time_weeks, moq_units, currency, tags, notes) VALUES
('Proveedor Empaques A', 'Packaging', 'México', 'LATAM', '', 'Packaging Materials', ARRAY['Cajas de cartón', 'Empaques primarios'], 'preferred', 95, 4, 10000, 'USD', ARRAY['packaging', 'mexico', 'tier1'], 'Proveedor estratégico de empaques primarios.'),
('Proveedor Plásticos B', 'Raw Materials', 'Brasil', 'LATAM', '', 'Plastic Components', ARRAY['Resinas plásticas', 'Componentes inyectados'], 'standard', 95, 6, 5000, 'USD', ARRAY['plasticos', 'brasil', 'at-risk'], 'OTIF actual 87%. Requiere plan de mejora activo.'),
('Proveedor Global Metales C', 'Raw Materials', 'Alemania', 'Global', '', 'Metal Components', ARRAY['Láminas de acero', 'Componentes metálicos'], 'strategic', 98, 8, 50000, 'EUR', ARRAY['metales', 'global', 'estrategico'], 'Único proveedor calificado para componentes metálicos críticos.')
ON CONFLICT DO NOTHING;
