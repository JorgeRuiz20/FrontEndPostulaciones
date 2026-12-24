// Vacantes publicadas a partir del documento remitido por RR. HH.
export interface VacantePublica {
  id: string; area: string; puesto: string; perfil: 'Administrativo' | 'Operativo';
  secciones: { titulo: string; contenido: string[] }[];
}
export const VACANTES_PUBLICAS: VacantePublica[] = [
  {
    "id": "asistente-comercio-exterior",
    "area": "COMERCIO EXTERIOR",
    "puesto": "Asistente de Comercio Exterior con experiencia en empresas textiles / industriales",
    "perfil": "Administrativo",
    "secciones": [
      {
        "titulo": "¿A QUIÉN BUSCAMOS?",
        "contenido": [
          "Egresado/Bachiller de Administración, Negocios Internacionales, Ingeniería Industrial.",
          "Experiencia en mínima de 1 año en el puesto de Asistente de Comercio Exterior en empresas del rubro textil o industrial.",
          "Conocimientos de operatividad de importación y Exportacion",
          "Manejo de Excel a nivel avanzado (Macros)",
          "Inglés nivel avanzado.",
          "Disponibilidad para trabajar en Zárate - San Juan de Lurigancho."
        ]
      },
      {
        "titulo": "FUNCIONES",
        "contenido": [
          "Coordinación con las áreas de producción y planeamiento de la fabrica",
          "Comunicación constante con agencias de carga y proveedores varios.",
          "Cotización y revisión de fletes internacionales.",
          "Coordinación de entrega de embarques a los diversos almacenes",
          "Control de Gastos por despacho",
          "Elaboración de informes"
        ]
      }
    ]
  },
  {
    "id": "supervisor-almacen-chincha",
    "area": "ALMACÉN",
    "puesto": "Supervisor de almacén - Chincha",
    "perfil": "Administrativo",
    "secciones": [
      {
        "titulo": "¿A QUIÉN BUSCAMOS?",
        "contenido": [
          "Estudios técnicos o universitarios en Logística, Administración, Ingeniería Industrial o carreras afines.",
          "Experiencia en supervisión de almacenes y manejo de inventarios.",
          "Manejo de Excel y sistemas de gestión de almacenes o ERP.",
          "Experiencia liderando equipos de trabajo.",
          "Disponibilidad para trabajar en el horario indicado por la empresa."
        ]
      },
      {
        "titulo": "FUNCIONES",
        "contenido": [
          "Supervisar la recepción, almacenamiento, preparación y despacho de productos.",
          "Controlar los inventarios y coordinar la realización de conteos cíclicos y generales.",
          "Asegurar el orden, la limpieza y la adecuada identificación de los productos.",
          "Coordinar y asignar tareas al equipo de almacén, dando seguimiento a su desempeño.",
          "Verificar documentos, guías y registros relacionados con los movimientos de mercadería.",
          "Reportar diferencias, daños, faltantes y otros incidentes, proponiendo acciones correctivas.",
          "Coordinar con las áreas de compras, ventas, transporte y logística para cumplir los plazos de entrega.",
          "Velar por el cumplimiento de las normas de seguridad y los procedimientos internos."
        ]
      }
    ]
  },
  {
    "id": "auxiliar-contabilidad",
    "area": "CONTABILIDAD",
    "puesto": "Auxiliar de contabilidad experiencia en empresas industriales",
    "perfil": "Administrativo",
    "secciones": [
      {
        "titulo": "¿A QUIÉN BUSCAMOS?",
        "contenido": [
          "Egresado universitario de la carrera de Contabilidad.",
          "Experiencia mínima de un año en el registro contable de transacciones económicas.",
          "Conocimiento del Plan Contable General Empresarial y dinámica contable.",
          "Conocimientos básicos de normativa tributaria y Normas Internacionales de Información Financiera (NIIF).",
          "Manejo de Microsoft Excel a nivel intermedio.",
          "Manejo de sistemas contables o ERP.",
          "Deseable conocimiento de las actualizaciones del PCGE y la NIIF 18.",
          "Deseable experiencia en empresas industriales, textiles o manufactureras.",
          "Disponibilidad para laborar presencialmente en San Juan de Lurigancho."
        ]
      },
      {
        "titulo": "FUNCIONES",
        "contenido": [
          "Registrar y validar las transacciones económicas de la empresa.",
          "Revisar la documentación sustentatoria de las operaciones contables.",
          "Apoyar en el análisis y conciliación de cuentas.",
          "Brindar soporte en los procesos de cierre contable.",
          "Participar en las actividades de adecuación a los cambios normativos contables nacionales e internacionales."
        ]
      }
    ]
  },
  {
    "id": "asistente-recursos-humanos",
    "area": "RECURSOS HUMANOS",
    "puesto": "Asistente de recursos humanos exp. en empresas industriales",
    "perfil": "Administrativo",
    "secciones": [
      {
        "titulo": "¿A QUIÉN BUSCAMOS?",
        "contenido": [
          "Egresado(a) o bachiller universitario(a) de Administración, Recursos Humanos, Relaciones Industriales, Psicología, Ingeniería Industrial o carreras afines.",
          "Experiencia mínima de 2 años en Administración de Personal o puestos similares.",
          "Experiencia en gestión de ingresos, ceses y administración de legajos.",
          "Manejo de T-Registro (indispensable).",
          "Conocimientos de legislación laboral peruana.",
          "Manejo de Excel a nivel intermedio (indispensable).",
          "Deseable experiencia en empresas textiles, industriales o manufactureras.",
          "Disponibilidad para trabajar presencialmente en San Juan de Lurigancho."
        ]
      },
      {
        "titulo": "FUNCIONES",
        "contenido": [
          "Gestionar, revisar y mantener actualizados los legajos físicos y digitales de los trabajadores.",
          "Apoyar en el registro de ingresos, bajas y actualizaciones del personal en el sistema interno y T-Registro.",
          "Gestionar la documentación correspondiente a ingresos, renuncias y ceses.",
          "Elaborar reportes diarios y semanales de ingresos, ceses y movimientos de personal.",
          "Consolidar y verificar información para su envío oportuno a Planillas y Bienestar Social.",
          "Realizar seguimiento a la documentación de derechohabientes, Seguro Vida Ley y practicantes.",
          "Apoyar en el control de entrega de uniformes, fotocheck y asignación de casilleros.",
          "Atender consultas y solicitudes administrativas de los trabajadores.",
          "Brindar soporte en la elaboración de indicadores, procedimientos y documentación para auditorías.",
          "Realizar otras funciones relacionadas con Administración de Personal."
        ]
      }
    ]
  },
  {
    "id": "maquinista-costura",
    "area": "COSTURA",
    "puesto": "Maquinista de Costura",
    "perfil": "Operativo",
    "secciones": [
      {
        "titulo": "Información del puesto",
        "contenido": [
          "Operaciones: RECTA – REMALLE – RECUBIERTA"
        ]
      },
      {
        "titulo": "¿A QUIÉN BUSCAMOS?",
        "contenido": [
          "Experiencia mínima de 6 meses como costurero, manejando maquinas RECTA, REMALLE, RECUBIERTA, TELA PUNTO.",
          "Disponibilidad para trabajar en San Juan de Lurigancho.",
          "Disponibilidad para laborar en horario full time."
        ]
      },
      {
        "titulo": "¿QUÉ OFRECEMOS?",
        "contenido": [
          "Ingreso a planilla desde el 1er día.",
          "Todos los beneficios de ley (100%).",
          "Almuerzo cubierto al 50%.",
          "Pagos semanales",
          "Capacitaciones al personal",
          "Buen clima laboral"
        ]
      }
    ]
  },
  {
    "id": "auditor-calidad",
    "area": "CALIDAD",
    "puesto": "Auditores de Calidad Confecciones Y/O Textil",
    "perfil": "Operativo",
    "secciones": [
      {
        "titulo": "¿A QUIÉN BUSCAMOS?",
        "contenido": [
          "Experiencia de mínima de 6 Meses en procesos de calidad de Corte, Costura, Acabados o/y tela",
          "Conocimientos de medidas, procesos de prenda y/o Tela",
          "Disponibilidad para trabajar en San Juan de Lurigancho.",
          "Disponibilidad para laborar en horario full time."
        ]
      },
      {
        "titulo": "¿QUÉ OFRECEMOS?",
        "contenido": [
          "Ingreso a planilla desde el 1er día.",
          "Todos los beneficios de ley (100%).",
          "Almuerzo cubierto al 50%.",
          "Pagos semanales",
          "Capacitaciones al personal",
          "Buen clima laboral"
        ]
      }
    ]
  },
  {
    "id": "inspector-prendas",
    "area": "INSPECCIÓN",
    "puesto": "Inspector (a) de prendas",
    "perfil": "Operativo",
    "secciones": [
      {
        "titulo": "¿A QUIÉN BUSCAMOS?",
        "contenido": [
          "Ser mayor de edad.",
          "Estudios mínimos de secundaria completa o estudios técnicos truncos.",
          "Deseable experiencia en el rubro industrial o textil.",
          "Ser una persona proactiva y dinámica.",
          "Disposición para hacer trabajos manuales.",
          "Disposición por aprender del rubro.",
          "Disponibilidad a tiempo completo y horas extras."
        ]
      },
      {
        "titulo": "¿CUÁLES SERÁN TUS PRINCIPALES RESPONSABILIDADES?",
        "contenido": [
          "Realizar inspecciones de calidad en prendas terminadas.",
          "Revisar y reportar fallas de costura y/o tela.",
          "Revisión de prendas bajo control de tiempos."
        ]
      },
      {
        "titulo": "¿QUÉ OFRECEMOS?",
        "contenido": [
          "Ingreso a planilla desde el 1er día.",
          "Todos los beneficios de ley (100%).",
          "Almuerzo cubierto al 50%.",
          "Pagos semanales",
          "Capacitaciones al personal",
          "Buen clima laboral"
        ]
      }
    ]
  }
];
